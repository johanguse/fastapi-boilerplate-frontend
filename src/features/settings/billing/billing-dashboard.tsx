import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  AlertCircle,
  DollarSign,
  Download,
  FolderKanban,
  HardDrive,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import BillingInfoModal from '@/components/billing-info-modal'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CancelSubscriptionDialog } from '@/features/billing/components/cancel-subscription-dialog'
import { CurrentPlanCard } from '@/features/billing/components/current-plan-card'
import {
  useBillingActions,
  useBillingData,
} from '@/features/billing/hooks/use-billing-page'
import { useCanManageBilling } from '@/features/billing/hooks/use-can-manage-billing'
import { useCheckoutReturn } from '@/features/billing/hooks/use-checkout-return'
import { authApi } from '@/lib/api'

const currencyFormatters = new Map<string, Intl.NumberFormat>()
function formatMoney(locale: string, amountCents: number, currency: string) {
  const code = currency.toUpperCase()
  const key = `${locale}:${code}`
  let fmt = currencyFormatters.get(key)
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, { style: 'currency', currency: code })
    currencyFormatters.set(key, fmt)
  }
  return fmt.format(amountCents / 100)
}

export function BillingDashboard() {
  const { t, i18n } = useTranslation()
  const { isAwaitingActivation } = useCheckoutReturn()
  const { canManageBilling } = useCanManageBilling()
  const {
    activeOrganization,
    subscription,
    isLoadingSubscription,
    usage,
    billingHistory,
    isLoadingHistory,
  } = useBillingData(isAwaitingActivation)

  const { portalMutation, invalidateBilling } = useBillingActions()

  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false)
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<'portal' | null>(null)

  const { data: currentUser } = useQuery({
    queryKey: ['user', 'me'],
    queryFn: () => authApi.getCurrentUser(),
  })

  const hasBillingInfo =
    currentUser?.address_street &&
    currentUser?.address_city &&
    currentUser?.address_state &&
    currentUser?.address_postal_code &&
    currentUser?.country &&
    currentUser?.company_name &&
    currentUser?.tax_id

  const handleManageBilling = () => {
    if (!hasBillingInfo) {
      setPendingAction('portal')
      setIsBillingModalOpen(true)
      return
    }
    portalMutation.mutate()
  }

  const handleBillingModalSuccess = () => {
    setIsBillingModalOpen(false)
    if (pendingAction === 'portal') {
      portalMutation.mutate()
    }
    setPendingAction(null)
  }

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString(i18n.language, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      'default' | 'secondary' | 'destructive' | 'outline'
    > = {
      active: 'default',
      paid: 'default',
      trialing: 'secondary',
      past_due: 'destructive',
      failed: 'destructive',
      refunded: 'outline',
      canceled: 'outline',
      incomplete: 'outline',
    }

    return (
      <Badge variant={variants[status] || 'outline'}>
        {t(`billing.status.${status}`, status)}
      </Badge>
    )
  }

  if (!activeOrganization) {
    return (
      <Alert>
        <AlertCircle className='h-4 w-4' />
        <AlertDescription>
          {t('billing.noOrganization', 'Please select an organization first')}
        </AlertDescription>
      </Alert>
    )
  }

  if (isLoadingSubscription) {
    return (
      <div className='animate-pulse space-y-4'>
        <div className='h-64 rounded bg-muted' />
      </div>
    )
  }

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            {t('billing.noSubscription.title', 'No Active Subscription')}
          </CardTitle>
          <CardDescription>
            {t(
              'billing.noSubscription.description',
              "You don't have an active subscription yet."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to='/pricing'>
              {t('billing.noSubscription.viewPlans', 'View Pricing Plans')}
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className='space-y-8'>
      <BillingInfoModal
        isOpen={isBillingModalOpen}
        onClose={() => {
          setIsBillingModalOpen(false)
          setPendingAction(null)
        }}
        onSuccess={handleBillingModalSuccess}
        actionType='subscription'
      />

      <CancelSubscriptionDialog
        open={isCancelDialogOpen}
        onOpenChange={setIsCancelDialogOpen}
        orgId={activeOrganization.id}
        organizationName={activeOrganization.name}
        onCanceled={invalidateBilling}
      />

      <div className='grid gap-6 md:grid-cols-2'>
        <CurrentPlanCard
          subscription={subscription}
          onManageBilling={handleManageBilling}
          onCancelSubscription={() => setIsCancelDialogOpen(true)}
          canManage={canManageBilling}
          isManagingBilling={portalMutation.isPending}
        />

        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              <DollarSign className='h-5 w-5' />
              {t('billing.usage', 'Usage')}
            </CardTitle>
            <CardDescription>
              {t(
                'billing.usageDescription',
                'Current usage of your plan resources'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-6'>
            <div className='space-y-2'>
              <div className='flex items-center justify-between text-sm'>
                <span className='flex items-center gap-2'>
                  <FolderKanban className='h-4 w-4' />
                  {t('billing.projects', 'Projects')}
                </span>
                <span className='font-medium tabular-nums'>
                  {usage?.current_projects || 0} /{' '}
                  {usage && usage.max_projects < 0
                    ? '∞'
                    : usage?.max_projects || 0}
                </span>
              </div>
              <Progress value={usage?.projects_usage_percent || 0} />
            </div>

            <div className='space-y-2'>
              <div className='flex items-center justify-between text-sm'>
                <span className='flex items-center gap-2'>
                  <Users className='h-4 w-4' />
                  {t('billing.teamMembers', 'Team Members')}
                </span>
                <span className='font-medium tabular-nums'>
                  {usage?.current_users || 0} /{' '}
                  {usage && usage.max_users < 0 ? '∞' : usage?.max_users || 0}
                </span>
              </div>
              <Progress value={usage?.users_usage_percent || 0} />
            </div>

            <div className='space-y-2'>
              <div className='flex items-center justify-between text-sm'>
                <span className='flex items-center gap-2'>
                  <HardDrive className='h-4 w-4' />
                  {t('billing.storage', 'Storage')}
                </span>
                <span className='font-medium tabular-nums'>
                  {usage?.current_storage_gb || 0} GB /{' '}
                  {usage && usage.max_storage_gb < 0
                    ? '∞'
                    : `${usage?.max_storage_gb || 0} GB`}
                </span>
              </div>
              <Progress value={usage?.storage_usage_percent || 0} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('billing.history', 'Billing History')}</CardTitle>
          <CardDescription>
            {t('billing.historyDescription', 'View and download past invoices')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingHistory ? (
            <div className='animate-pulse space-y-2'>
              <div className='h-10 rounded bg-muted' />
              <div className='h-10 rounded bg-muted' />
            </div>
          ) : billingHistory?.items?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('billing.table.date', 'Date')}</TableHead>
                  <TableHead>
                    {t('billing.table.description', 'Description')}
                  </TableHead>
                  <TableHead>{t('billing.table.amount', 'Amount')}</TableHead>
                  <TableHead>{t('billing.table.status', 'Status')}</TableHead>
                  <TableHead className='text-right'>
                    {t('billing.table.invoice', 'Invoice')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {billingHistory.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className='tabular-nums'>
                      {formatDate(item.invoice_date)}
                    </TableCell>
                    <TableCell>{item.description || '-'}</TableCell>
                    <TableCell className='tabular-nums'>
                      {formatMoney(i18n.language, item.amount, item.currency)}
                    </TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                    <TableCell className='text-right'>
                      {item.invoice_pdf && (
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() =>
                            window.open(
                              item.invoice_pdf!,
                              '_blank',
                              'noopener,noreferrer'
                            )
                          }
                        >
                          <Download className='h-4 w-4' />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className='py-4 text-center text-muted-foreground'>
              {t('billing.noHistory', 'No billing history yet')}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
