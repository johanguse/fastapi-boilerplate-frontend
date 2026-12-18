import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ChevronUp,
  CreditCard,
  FolderKanban,
  HardDrive,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Progress } from '@/components/ui/progress'
import {
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrganizations } from '@/hooks/use-organizations'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

interface SubscriptionUsage {
  organization_id: number | string
  plan_name: string
  plan_display_name?: string | null
  status?: string | null
  trial_start?: string | null
  trial_end?: string | null
  max_projects: number
  max_users: number
  max_storage_gb: number
  current_projects: number
  current_users: number
  current_storage_gb: number
  projects_usage_percent: number
  users_usage_percent: number
  storage_usage_percent: number
}

const DAY_MS = 24 * 60 * 60 * 1000
const DEFAULT_TRIAL_DAYS = 14

// Constructed once at module load to avoid re-creating Intl.DateTimeFormat per render.
const TRIAL_END_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
})

function formatPlanLabel(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function SidebarPlanCardSkeleton() {
  return (
    <div className='mx-2 mb-2 rounded-xl border bg-card p-3'>
      <div className='mb-3 flex items-center gap-2'>
        <Skeleton className='h-8 w-8 rounded-lg' />
        <div className='space-y-1'>
          <Skeleton className='h-4 w-20' />
          <Skeleton className='h-3 w-24' />
        </div>
      </div>
      <div className='mb-3 space-y-2'>
        <Skeleton className='h-1.5 w-full' />
        <Skeleton className='h-3 w-2/3' />
      </div>
      <Skeleton className='h-8 w-full' />
    </div>
  )
}

function UsageBar({
  icon,
  label,
  used,
  limit,
  percent,
  unit = '',
}: {
  icon: ReactNode
  label: string
  used: number
  limit: number
  percent: number
  unit?: string
}) {
  const isUnlimited = limit < 0
  const displayLimit = isUnlimited ? '∞' : `${limit}${unit}`
  const safePercent = isUnlimited ? 0 : Math.min(100, Math.max(0, percent))

  return (
    <div>
      <div className='mb-1 flex items-center justify-between text-xs'>
        <span className='flex items-center gap-1.5 text-muted-foreground'>
          {icon}
          {label}
        </span>
        <span
          className={cn(
            'font-medium tabular-nums',
            !isUnlimited &&
              safePercent >= 80 &&
              'text-warning dark:text-warning'
          )}
        >
          {used}
          {unit}/{displayLimit}
        </span>
      </div>
      {!isUnlimited && <Progress value={safePercent} className='h-1.5' />}
    </div>
  )
}

/**
 * Live sidebar plan & usage card replacing static mock data.
 * Fetches organization usage from `/subscriptions/organizations/:id/usage`
 * with `refetchOnMount: 'always'` so changes made in Stripe Portal reflect
 * immediately on return.
 */
export function SidebarPlanCard() {
  const { t } = useTranslation()
  const { state } = useSidebar()
  const { activeOrganization, isLoading: orgLoading } = useOrganizations()
  const [open, setOpen] = useState(false)

  const { data: usageData, isLoading: usageLoading } =
    useQuery<SubscriptionUsage>({
      queryKey: ['subscription-usage', activeOrganization?.id],
      queryFn: async () => {
        const response = await api.get<SubscriptionUsage>(
          `/subscriptions/organizations/${activeOrganization?.id}/usage`
        )
        return response.data
      },
      enabled: !!activeOrganization?.id,
      refetchOnMount: 'always',
      retry: false,
    })

  const isLoading = orgLoading || (!!activeOrganization?.id && usageLoading)

  const rawPlanName = usageData?.plan_name || activeOrganization?.plan || 'free'
  const isPaidPlan =
    rawPlanName.toLowerCase() !== 'free' &&
    usageData?.status !== 'canceled' &&
    usageData?.status !== 'cancelled'
  const planName = usageData?.plan_display_name || formatPlanLabel(rawPlanName)

  const trialEnd = usageData?.trial_end ? new Date(usageData.trial_end) : null
  const trialStart = usageData?.trial_start
    ? new Date(usageData.trial_start)
    : null
  const now = Date.now()
  const isTrialing =
    usageData?.status === 'trialing' && !!trialEnd && trialEnd.getTime() > now

  const projectsPercent = usageData?.projects_usage_percent ?? 0
  const usersPercent = usageData?.users_usage_percent ?? 0
  const storagePercent = usageData?.storage_usage_percent ?? 0
  const nearLimit =
    projectsPercent >= 80 || usersPercent >= 80 || storagePercent >= 80

  if (state === 'collapsed') {
    if (isLoading) {
      return (
        <SidebarMenu>
          <SidebarMenuItem>
            <Skeleton className='mx-auto h-8 w-8 rounded-md' />
          </SidebarMenuItem>
        </SidebarMenu>
      )
    }

    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <Button
            asChild
            variant='ghost'
            size='icon'
            title={planName}
            className={cn(
              'mx-auto h-8 w-8',
              isPaidPlan || isTrialing
                ? 'text-primary'
                : 'text-muted-foreground'
            )}
          >
            <Link to='/settings/billing'>
              {isTrialing || !isPaidPlan ? (
                <Sparkles className='h-4 w-4' />
              ) : (
                <CreditCard className='h-4 w-4' />
              )}
              <span className='sr-only'>{planName}</span>
            </Link>
          </Button>
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  if (isLoading) {
    return <SidebarPlanCardSkeleton />
  }

  if (isTrialing && trialEnd) {
    const totalMs =
      trialStart && trialEnd.getTime() > trialStart.getTime()
        ? trialEnd.getTime() - trialStart.getTime()
        : DEFAULT_TRIAL_DAYS * DAY_MS
    const remainingMs = trialEnd.getTime() - now
    const elapsedPercent = Math.min(
      100,
      Math.max(0, ((totalMs - remainingMs) / totalMs) * 100)
    )
    const daysLeft = Math.max(0, Math.ceil(remainingMs / DAY_MS))
    const endLabel = TRIAL_END_FORMATTER.format(trialEnd)

    return (
      <div className='mx-2 mb-2 overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-card to-card p-3.5 shadow-xs'>
        <div className='mb-3 flex items-center gap-2'>
          <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15'>
            <Sparkles className='h-4 w-4 text-primary' />
          </div>
          <div className='min-w-0 leading-tight'>
            <p className='truncate font-semibold text-sm'>
              {t('sidebar.plan.trialTitle', '{{plan}} trial', {
                plan: planName,
              })}
            </p>
            <p className='truncate text-muted-foreground text-xs'>
              {t('sidebar.plan.trialEndsOn', 'Ends {{date}}', {
                date: endLabel,
              })}
            </p>
          </div>
        </div>

        <div className='mb-2 flex items-baseline gap-1.5'>
          <span className='font-semibold text-2xl text-primary tabular-nums'>
            {daysLeft}
          </span>
          <span className='text-muted-foreground text-xs'>
            {t('sidebar.plan.daysLeft', 'days left')}
          </span>
        </div>
        <Progress value={elapsedPercent} className='mb-3 h-1.5' />

        <Button asChild size='sm' className='w-full'>
          <Link to='/pricing'>
            <Zap className='mr-1.5 h-3.5 w-3.5' />
            {t('sidebar.plan.upgradeNow', 'Upgrade now')}
          </Link>
        </Button>
      </div>
    )
  }

  const usageBars = usageData ? (
    <div className='space-y-2.5'>
      <UsageBar
        icon={<FolderKanban className='h-3.5 w-3.5' />}
        label={t('sidebar.plan.projects', 'Projects')}
        used={usageData.current_projects}
        limit={usageData.max_projects}
        percent={projectsPercent}
      />
      <UsageBar
        icon={<Users className='h-3.5 w-3.5' />}
        label={t('sidebar.plan.members', 'Members')}
        used={usageData.current_users}
        limit={usageData.max_users}
        percent={usersPercent}
      />
      <UsageBar
        icon={<HardDrive className='h-3.5 w-3.5' />}
        label={t('sidebar.plan.storage', 'Storage')}
        used={usageData.current_storage_gb}
        limit={usageData.max_storage_gb}
        percent={storagePercent}
        unit='GB'
      />
    </div>
  ) : null

  if (!isPaidPlan) {
    return (
      <div className='mx-2 mb-2 rounded-xl border bg-gradient-to-br from-primary/10 via-card to-card p-3.5 shadow-xs'>
        <div className='mb-2.5 flex items-center gap-2'>
          <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15'>
            <Sparkles className='h-4 w-4 text-primary' />
          </div>
          <div className='min-w-0 leading-tight'>
            <p className='truncate font-semibold text-sm'>{planName}</p>
            <p className='truncate text-muted-foreground text-xs'>
              {t('sidebar.plan.freeHint', 'Upgrade for higher limits')}
            </p>
          </div>
        </div>

        {usageBars && <div className='mb-3'>{usageBars}</div>}

        <Button asChild size='sm' className='w-full'>
          <Link to='/pricing'>
            <Zap className='mr-1.5 h-3.5 w-3.5' />
            {t('sidebar.upgradeToPro', 'Upgrade to Pro')}
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className='mx-2 mb-2 rounded-xl border bg-card shadow-xs'
    >
      <div className='relative flex items-center gap-2.5 p-2.5'>
        <div className='relative flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15'>
          <CreditCard className='size-4 text-primary' />
          {nearLimit && (
            <span className='absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card bg-warning'>
              <span className='sr-only'>
                {t('sidebar.plan.nearLimit', 'Near a plan limit')}
              </span>
            </span>
          )}
        </div>
        <Link
          to='/settings/billing'
          className='min-w-0 flex-1 rounded-md leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
        >
          <p className='truncate pr-8 font-semibold text-sm'>{planName}</p>
          <p className='truncate text-muted-foreground text-xs'>
            {nearLimit
              ? t('sidebar.plan.nearLimit', 'Near a plan limit')
              : t('sidebar.plan.activePlan', 'Active subscription')}
          </p>
        </Link>
        <CollapsibleTrigger asChild>
          <Button
            variant='ghost'
            size='icon'
            className='absolute top-2.5 right-2.5 size-7 text-muted-foreground'
          >
            <ChevronUp
              className={cn(
                'size-4 transition-transform duration-200 ease-out motion-reduce:transition-none',
                !open && 'rotate-180'
              )}
            />
            <span className='sr-only'>
              {open
                ? t('sidebar.plan.hideUsage', 'Hide plan usage')
                : t('sidebar.plan.showUsage', 'Show plan usage')}
            </span>
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className='space-y-3 border-t px-3 py-3'>
          {usageBars}
          <Button
            asChild
            variant='outline'
            size='sm'
            className='h-7 w-full text-xs'
          >
            <Link to='/settings/billing'>
              {t('sidebar.plan.manage', 'Manage billing')}
            </Link>
          </Button>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
