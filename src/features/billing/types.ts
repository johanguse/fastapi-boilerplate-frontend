export type BillingCycle = 'monthly' | 'yearly'

export interface SubscriptionPlan {
  id: number | string
  name: string
  display_name: string
  description?: string | null
  price_monthly_usd: number
  price_yearly_usd: number
  price_monthly_eur?: number | null
  price_yearly_eur?: number | null
  price_monthly_gbp?: number | null
  price_yearly_gbp?: number | null
  price_monthly_brl?: number | null
  price_yearly_brl?: number | null
  max_projects: number
  max_users: number
  max_storage_gb: number
  features?: string[] | Record<string, unknown> | null
  is_popular?: boolean
}

export interface Subscription {
  id: number | string
  organization_id: number | string
  plan_id: number | string
  stripe_customer_id?: string | null
  stripe_subscription_id?: string | null
  stripe_managed?: boolean
  status: string
  billing_cycle?: BillingCycle | null
  current_period_start?: string | null
  current_period_end?: string | null
  cancel_at_period_end: boolean
  canceled_at?: string | null
  trial_start?: string | null
  trial_end?: string | null
  scheduled_plan_name?: string | null
  scheduled_billing_cycle?: BillingCycle | null
  scheduled_change_at?: string | null
  current_users_count: number
  current_projects_count: number
  current_storage_gb: number
  plan: SubscriptionPlan
}

export interface UsageMetrics {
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

export interface BillingHistoryItem {
  id: number | string
  stripe_invoice_id?: string | null
  amount: number
  currency: string
  status: string
  invoice_date: string
  paid_at?: string | null
  invoice_url?: string | null
  invoice_pdf?: string | null
  description?: string | null
}

export interface PlanChangePreview {
  change: 'upgrade' | 'interval_up' | 'downgrade' | 'same'
  charge_today_cents: number
  effective_at: string
}

export interface PlanChangeResult {
  success: boolean
  result: 'changed' | 'scheduled' | 'payment_pending' | 'same'
  plan: string
  cycle: BillingCycle
  cancel_at_period_end?: boolean
  scheduled_change_at?: string | null
}
