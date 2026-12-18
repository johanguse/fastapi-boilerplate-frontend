import {
  AlertCircle,
  Calendar,
  CreditCard,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { Subscription } from '@/features/billing/types'

const currencyFormatters = new Map<string, Intl.NumberFormat>()
function getCurrencyFormatter(locale: string, currency: string) {
  const key = `${locale}:${currency}`
  let fmt = currencyFormatters.get(key)
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, { style: 'currency', currency })
    currencyFormatters.set(key, fmt)
  }
  return fmt
}

interface CurrentPlanCardProps {
  readonly subscription: Subscription
  readonly onManageBilling: () => void
  readonly onCancelSubscription: () => void
  readonly canManage?: boolean
  readonly isManagingBilling?: boolean
}

export function CurrentPlanCard({
  subscription,
  onManageBilling,
  onCancelSubscription,
  canManage = true,
  isManagingBilling = false,
}: CurrentPlanCardProps) {
  const { t, i18n } = useTranslation()

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString(i18n.language, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

  const formatCurrency = (amount: number, currency: string) =>
    getCurrencyFormatter(i18n.language, currency.toUpperCase()).format(
      amount / 100
    )

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      'default' | 'secondary' | 'destructive' | 'outline'
    > = {
      active: 'default',
      trialing: 'secondary',
      past_due: 'destructive',
      canceled: 'outline',
      incomplete: 'outline',
    }

    return (
      <Badge variant={variants[status] || 'outline'}>
        {t(`billing.status.${status}`, status)}
      </Badge>
    )
  }

  const isStripeManaged =
    subscription.stripe_managed ?? Boolean(subscription.stripe_subscription_id)

  const priceCents =
    subscription.billing_cycle === 'yearly'
      ? subscription.plan.price_yearly_usd
      : subscription.plan.price_monthly_usd

  const periodLabel =
    subscription.billing_cycle === 'yearly'
      ? t('pricing.year', 'year')
      : t('billing.month', 'month')

  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <CreditCard className='h-5 w-5' />
          {t('billing.currentPlan', 'Current Plan')}
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='flex items-center justify-between'>
          <div>
            <p className='font-bold text-2xl'>
              {subscription.plan.display_name}
            </p>
            <p className='text-muted-foreground text-sm tabular-nums'>
              {formatCurrency(priceCents, 'USD')}/{periodLabel}
            </p>
          </div>
          {getStatusBadge(subscription.status)}
        </div>

        <Separator />

        <div className='space-y-2'>
          <div className='flex items-center justify-between text-sm'>
            <span className='flex items-center gap-2 text-muted-foreground'>
              <Calendar className='h-4 w-4' />
              {t('billing.nextBilling', 'Next billing date')}
            </span>
            <span className='font-medium tabular-nums'>
              {subscription.current_period_end
                ? formatDate(subscription.current_period_end)
                : '—'}
            </span>
          </div>

          {subscription.scheduled_plan_name && (
            <Alert className='border-primary/30 bg-primary/5'>
              <Calendar className='h-4 w-4 text-primary' />
              <AlertDescription>
                {t('billing.scheduledChangeNotice', {
                  plan: subscription.scheduled_plan_name,
                  date: subscription.scheduled_change_at
                    ? formatDate(subscription.scheduled_change_at)
                    : '',
                  defaultValue: 'Scheduled switch to {{plan}} on {{date}}.',
                })}
              </AlertDescription>
            </Alert>
          )}

          {subscription.cancel_at_period_end && (
            <Alert className='border-warning/40 bg-warning/10'>
              <Calendar className='h-4 w-4 text-warning' />
              <AlertDescription>
                <p className='font-medium'>
                  {t('billing.cancelScheduledTitle', 'Cancellation scheduled')}
                </p>
                <p className='text-muted-foreground text-sm'>
                  {subscription.current_period_end
                    ? t('billing.cancelScheduledUntil', {
                        date: formatDate(subscription.current_period_end),
                        defaultValue:
                          'Your plan stays active until {{date}}, after which it will end.',
                      })
                    : t(
                        'billing.cancelScheduled',
                        'Your subscription will be canceled at the end of the billing period.'
                      )}
                </p>
              </AlertDescription>
            </Alert>
          )}
        </div>

        {!subscription.cancel_at_period_end &&
          canManage &&
          !isStripeManaged && (
            <Alert>
              <AlertCircle className='h-4 w-4' />
              <AlertDescription>
                {t(
                  'billing.notStripeManaged',
                  'This plan is managed outside Stripe. Contact support if you need to change it.'
                )}
              </AlertDescription>
            </Alert>
          )}

        {canManage && isStripeManaged && (
          <div className='flex flex-wrap gap-2 pt-2'>
            <Button
              variant='outline'
              size='sm'
              className='flex-1'
              onClick={onManageBilling}
              disabled={isManagingBilling}
            >
              {isManagingBilling ? (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              ) : (
                <ExternalLink className='mr-2 h-4 w-4' />
              )}
              {subscription.cancel_at_period_end
                ? t('billing.resumeOrChangePlan', 'Resume or change plan')
                : t('billing.managePortal', 'Manage Billing')}
            </Button>
            {!subscription.cancel_at_period_end && (
              <Button
                variant='outline'
                size='sm'
                className='text-destructive hover:text-destructive'
                onClick={onCancelSubscription}
              >
                {t('billing.cancelSubscription', 'Cancel')}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
