import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Check, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import BillingInfoModal from '@/components/billing-info-modal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ChangePlanDialog } from '@/features/billing/components/change-plan-dialog'
import { PromoCodeBadge } from '@/features/billing/components/promo-code-badge'
import {
  useBillingActions,
  useBillingData,
} from '@/features/billing/hooks/use-billing-page'
import { useCanManageBilling } from '@/features/billing/hooks/use-can-manage-billing'
import { readPlanSelection } from '@/features/billing/lib/plan-selection'
import type { BillingCycle, SubscriptionPlan } from '@/features/billing/types'
import { authApi } from '@/lib/api'

export const Route = createFileRoute('/_authenticated/pricing/')({
  component: PricingPage,
})

const defaultPlans: SubscriptionPlan[] = [
  {
    id: 'starter',
    name: 'starter',
    display_name: 'Starter',
    description: 'Perfect for getting started',
    price_monthly_usd: 990,
    price_yearly_usd: 9900,
    price_monthly_eur: 890,
    price_yearly_eur: 8900,
    price_monthly_gbp: 790,
    price_yearly_gbp: 7900,
    price_monthly_brl: 4990,
    price_yearly_brl: 49900,
    max_projects: 3,
    max_users: 5,
    max_storage_gb: 5,
    features: ['3 projects', '5 team members', '5GB storage', 'Basic support'],
  },
  {
    id: 'pro',
    name: 'pro',
    display_name: 'Professional',
    description: 'For growing teams',
    price_monthly_usd: 2990,
    price_yearly_usd: 29900,
    price_monthly_eur: 2690,
    price_yearly_eur: 26900,
    price_monthly_gbp: 2390,
    price_yearly_gbp: 23900,
    price_monthly_brl: 14990,
    price_yearly_brl: 149900,
    max_projects: 10,
    max_users: 20,
    max_storage_gb: 50,
    features: [
      '10 projects',
      '20 team members',
      '50GB storage',
      'Priority support',
      'Advanced analytics',
    ],
    is_popular: true,
  },
  {
    id: 'business',
    name: 'business',
    display_name: 'Business',
    description: 'For large organizations',
    price_monthly_usd: 9990,
    price_yearly_usd: 99900,
    price_monthly_eur: 8990,
    price_yearly_eur: 89900,
    price_monthly_gbp: 7990,
    price_yearly_gbp: 79900,
    price_monthly_brl: 49990,
    price_yearly_brl: 499900,
    max_projects: 50,
    max_users: 100,
    max_storage_gb: 500,
    features: [
      'Unlimited projects',
      '100 team members',
      '500GB storage',
      '24/7 priority support',
      'Advanced analytics',
      'Custom integrations',
      'Dedicated account manager',
    ],
  },
]

const LIVE_STRIPE_STATUSES = new Set([
  'active',
  'trialing',
  'past_due',
  'unpaid',
])

function extractFeatureList(plan: SubscriptionPlan): string[] {
  if (Array.isArray(plan.features)) {
    return plan.features.slice(3)
  }
  return []
}

function PricingPage() {
  const { t, i18n } = useTranslation()
  const { canManageBilling } = useCanManageBilling()
  const { activeOrganization, subscription, plans } = useBillingData()
  const {
    checkoutMutation,
    previewPlanChangeMutation,
    changePlanMutation,
    pendingPlanChange,
    clearPendingPlanChange,
  } = useBillingActions()

  const [isYearly, setIsYearly] = useState(false)
  const [highlightedPlan, setHighlightedPlan] = useState<string | null>(null)
  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false)
  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlan | null>(null)

  useEffect(() => {
    const saved = readPlanSelection(window.location.search)
    if (saved) {
      setIsYearly(saved.billing === 'yearly')
      setHighlightedPlan(saved.plan)
    }
  }, [])

  const { data: currentUser } = useQuery({
    queryKey: ['user', 'me'],
    queryFn: () => authApi.getCurrentUser(),
  })

  const availablePlans: SubscriptionPlan[] =
    plans && plans.length > 0
      ? plans.filter((p) => p.name.toLowerCase() !== 'free')
      : defaultPlans

  const displayPlans = availablePlans.length > 0 ? availablePlans : defaultPlans

  const hasLiveStripeSubscription =
    Boolean(subscription?.stripe_subscription_id) &&
    LIVE_STRIPE_STATUSES.has(subscription?.status ?? '')

  const getCurrency = () => {
    const lang = i18n.language
    if (lang.startsWith('en-GB')) return 'GBP'
    if (lang.startsWith('pt')) return 'BRL'
    if (lang.startsWith('fr') || lang.startsWith('de') || lang.startsWith('es'))
      return 'EUR'
    return 'USD'
  }

  const formatPrice = (plan: SubscriptionPlan) => {
    const currency = getCurrency()
    const priceKey = isYearly
      ? (`price_yearly_${currency.toLowerCase()}` as keyof SubscriptionPlan)
      : (`price_monthly_${currency.toLowerCase()}` as keyof SubscriptionPlan)

    let price = plan[priceKey] as number | null | undefined
    if (!price) {
      price = isYearly ? plan.price_yearly_usd : plan.price_monthly_usd
    }

    const amount = price / 100
    return new Intl.NumberFormat(i18n.language, {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    if (!activeOrganization) {
      toast.error(
        t(
          'pricing.errors.noOrganization',
          'Please select an organization first'
        )
      )
      return
    }

    if (!canManageBilling) {
      toast.error(
        t(
          'billing.restricted.description',
          'Only organization owners and admins can manage subscriptions.'
        )
      )
      return
    }

    const cycle: BillingCycle = isYearly ? 'yearly' : 'monthly'

    if (hasLiveStripeSubscription) {
      previewPlanChangeMutation.mutate({
        plan: plan.name,
        planDisplayName: plan.display_name,
        cycle,
      })
      return
    }

    const hasBillingInfo =
      currentUser?.address_street &&
      currentUser?.address_city &&
      currentUser?.address_state &&
      currentUser?.address_postal_code &&
      currentUser?.country &&
      currentUser?.company_name &&
      currentUser?.tax_id

    if (!hasBillingInfo) {
      setPendingPlan(plan)
      setIsBillingModalOpen(true)
      return
    }

    checkoutMutation.mutate({
      plan: plan.name,
      cycle,
      returnTo: '/settings/billing',
    })
  }

  const isBusy =
    checkoutMutation.isPending ||
    previewPlanChangeMutation.isPending ||
    changePlanMutation.isPending

  return (
    <div className='container mx-auto px-4 py-8'>
      <BillingInfoModal
        isOpen={isBillingModalOpen}
        onClose={() => {
          setIsBillingModalOpen(false)
          setPendingPlan(null)
        }}
        onSuccess={() => {
          setIsBillingModalOpen(false)
          if (pendingPlan) {
            checkoutMutation.mutate({
              plan: pendingPlan.name,
              cycle: isYearly ? 'yearly' : 'monthly',
              returnTo: '/settings/billing',
            })
            setPendingPlan(null)
          }
        }}
        actionType='subscription'
      />

      <ChangePlanDialog
        pending={pendingPlanChange}
        isPending={changePlanMutation.isPending}
        onCancel={clearPendingPlanChange}
        onConfirm={(pending) =>
          changePlanMutation.mutate({
            plan: pending.planName,
            cycle: pending.cycle,
          })
        }
      />

      <div className='mx-auto max-w-6xl'>
        <div className='mb-12 text-center'>
          <div className='mb-3 flex justify-center'>
            <PromoCodeBadge />
          </div>
          <h1 className='mb-4 font-bold text-4xl'>
            {t('pricing.title', { defaultValue: 'Choose Your Plan' })}
          </h1>
          <p className='mb-8 text-lg text-muted-foreground'>
            {t(
              'pricing.subtitle',
              'Select the perfect plan for your team. Upgrade or downgrade anytime.'
            )}
          </p>

          <div className='flex items-center justify-center gap-4'>
            <Label
              htmlFor='billing-toggle'
              className={!isYearly ? 'font-semibold' : ''}
            >
              {t('pricing.monthly', 'Monthly')}
            </Label>
            <Switch
              id='billing-toggle'
              checked={isYearly}
              onCheckedChange={setIsYearly}
            />
            <Label
              htmlFor='billing-toggle'
              className={isYearly ? 'font-semibold' : ''}
            >
              {t('pricing.yearly', 'Yearly')}
              <Badge variant='secondary' className='ml-2'>
                {t('pricing.save', 'Save 17%')}
              </Badge>
            </Label>
          </div>
        </div>

        <div className='grid gap-8 md:grid-cols-3'>
          {displayPlans.map((plan) => {
            const isPopular =
              plan.is_popular ||
              plan.name === 'pro' ||
              plan.name === highlightedPlan
            const isCurrentPlan =
              hasLiveStripeSubscription &&
              subscription?.plan?.name === plan.name &&
              (subscription?.billing_cycle ?? 'monthly') ===
                (isYearly ? 'yearly' : 'monthly')

            return (
              <Card
                key={String(plan.id)}
                className={
                  isPopular ? 'relative border-primary shadow-lg' : 'relative'
                }
              >
                {isPopular && (
                  <div className='absolute -top-4 left-1/2 -translate-x-1/2'>
                    <Badge className='px-4 py-1'>
                      {t('pricing.popular', 'Most Popular')}
                    </Badge>
                  </div>
                )}

                <CardHeader>
                  <CardTitle className='text-2xl'>
                    {plan.display_name}
                  </CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                  <div className='mt-4'>
                    <span className='font-bold text-4xl tabular-nums'>
                      {formatPrice(plan)}
                    </span>
                    <span className='text-muted-foreground'>
                      /
                      {isYearly
                        ? t('pricing.year', 'year')
                        : t('pricing.month', 'month')}
                    </span>
                  </div>
                </CardHeader>

                <CardContent>
                  <ul className='space-y-3'>
                    <li className='flex items-center gap-2'>
                      <Check className='h-5 w-5 text-primary' />
                      <span>
                        {t('pricing.features.projects', {
                          count: plan.max_projects,
                          defaultValue: `${plan.max_projects} projects`,
                        })}
                      </span>
                    </li>
                    <li className='flex items-center gap-2'>
                      <Check className='h-5 w-5 text-primary' />
                      <span>
                        {t('pricing.features.users', {
                          count: plan.max_users,
                          defaultValue: `${plan.max_users} team members`,
                        })}
                      </span>
                    </li>
                    <li className='flex items-center gap-2'>
                      <Check className='h-5 w-5 text-primary' />
                      <span>
                        {t('pricing.features.storage', {
                          size: plan.max_storage_gb,
                          defaultValue: `${plan.max_storage_gb}GB storage`,
                        })}
                      </span>
                    </li>
                    {extractFeatureList(plan).map((feature) => (
                      <li key={feature} className='flex items-center gap-2'>
                        <Check className='h-5 w-5 text-primary' />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter>
                  <Button
                    className='w-full'
                    variant={isPopular ? 'default' : 'outline'}
                    onClick={() => handleSelectPlan(plan)}
                    disabled={isBusy || isCurrentPlan}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        {t('pricing.loading', 'Processing...')}
                      </>
                    ) : isCurrentPlan ? (
                      t('pricing.currentPlan', 'Current Plan')
                    ) : hasLiveStripeSubscription ? (
                      t('pricing.switchPlan', 'Switch Plan')
                    ) : (
                      t('pricing.subscribe', 'Get Started')
                    )}
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>

        <div className='mt-16'>
          <h2 className='mb-8 text-center font-bold text-2xl'>
            {t('pricing.faq.title', 'Frequently Asked Questions')}
          </h2>
          <div className='grid gap-6 md:grid-cols-2'>
            <Card>
              <CardHeader>
                <CardTitle>
                  {t('pricing.faq.cancel.question', 'Can I cancel anytime?')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className='text-muted-foreground'>
                  {t(
                    'pricing.faq.cancel.answer',
                    'Yes! You can cancel your subscription at any time. Your plan will remain active until the end of your billing period.'
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  {t('pricing.faq.change.question', 'Can I change plans?')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className='text-muted-foreground'>
                  {t(
                    'pricing.faq.change.answer',
                    'Absolutely! You can upgrade or downgrade your plan at any time. Upgrades are prorated automatically and downgrades take effect at the end of your billing period.'
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  {t(
                    'pricing.faq.payment.question',
                    'What payment methods do you accept?'
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className='text-muted-foreground'>
                  {t(
                    'pricing.faq.payment.answer',
                    'We accept all major credit cards and debit cards through our secure payment processor, Stripe.'
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  {t('pricing.faq.refund.question', 'Do you offer refunds?')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className='text-muted-foreground'>
                  {t(
                    'pricing.faq.refund.answer',
                    "We offer a 30-day money-back guarantee. If you're not satisfied, contact us for a full refund."
                  )}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
