import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { readPromoCode } from '@/features/billing/lib/promo-code'
import type {
  BillingCycle,
  BillingHistoryItem,
  PlanChangePreview,
  PlanChangeResult,
  Subscription,
  SubscriptionPlan,
  UsageMetrics,
} from '@/features/billing/types'
import { useOrganizations } from '@/hooks/use-organizations'
import { api } from '@/lib/api'

function extractErrorDetail(error: unknown, fallback: string): string {
  const axiosError = error as {
    response?: {
      data?: { detail?: string | { message?: string }; error?: string }
    }
    message?: string
  }
  const detail = axiosError?.response?.data?.detail
  if (typeof detail === 'string' && detail) return detail
  if (typeof detail === 'object' && detail?.message) return detail.message
  if (axiosError?.response?.data?.error) return axiosError.response.data.error
  return fallback
}

export function useBillingData(isAwaitingActivation = false) {
  const { activeOrganization } = useOrganizations()
  const orgId = activeOrganization?.id

  const subscriptionQuery = useQuery<Subscription | null>({
    queryKey: ['subscription', orgId],
    queryFn: async () => {
      try {
        const response = await api.get<Subscription>(
          `/subscriptions/organizations/${orgId}/subscription`
        )
        return response.data
      } catch (error) {
        const status = (error as { response?: { status?: number } }).response
          ?.status
        if (status === 404) return null
        throw error
      }
    },
    enabled: !!orgId,
    refetchOnMount: 'always',
    refetchInterval: isAwaitingActivation ? 2500 : false,
  })

  const usageQuery = useQuery<UsageMetrics>({
    queryKey: ['subscription-usage', orgId],
    queryFn: async () => {
      const response = await api.get<UsageMetrics>(
        `/subscriptions/organizations/${orgId}/usage`
      )
      return response.data
    },
    enabled: !!orgId,
    refetchOnMount: 'always',
    refetchInterval: isAwaitingActivation ? 2500 : false,
  })

  const historyQuery = useQuery<{ items: BillingHistoryItem[]; total: number }>(
    {
      queryKey: ['billing-history', orgId],
      queryFn: async () => {
        const response = await api.get<{
          items: BillingHistoryItem[]
          total: number
        }>(`/subscriptions/organizations/${orgId}/billing-history`)
        return response.data
      },
      enabled: !!orgId,
      refetchOnMount: 'always',
    }
  )

  const plansQuery = useQuery<SubscriptionPlan[]>({
    queryKey: ['subscription-plans'],
    queryFn: async () => {
      const response = await api.get<SubscriptionPlan[]>('/subscriptions/plans')
      return response.data
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  return {
    activeOrganization,
    subscription: subscriptionQuery.data ?? null,
    isLoadingSubscription: subscriptionQuery.isLoading,
    usage: usageQuery.data ?? null,
    billingHistory: historyQuery.data ?? null,
    isLoadingHistory: historyQuery.isLoading,
    plans: plansQuery.data ?? null,
    isLoadingPlans: plansQuery.isLoading,
  }
}

export interface PendingPlanChange {
  planName: string
  planDisplayName: string
  cycle: BillingCycle
  preview: PlanChangePreview
}

export function useBillingActions() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { activeOrganization } = useOrganizations()
  const orgId = activeOrganization?.id
  const [pendingPlanChange, setPendingPlanChange] =
    useState<PendingPlanChange | null>(null)

  const invalidateBilling = () => {
    queryClient.invalidateQueries({ queryKey: ['subscription'] })
    queryClient.invalidateQueries({ queryKey: ['subscription-usage'] })
    queryClient.invalidateQueries({ queryKey: ['billing-history'] })
    queryClient.invalidateQueries({ queryKey: ['organizations'] })
  }

  const checkoutMutation = useMutation({
    mutationFn: async ({
      plan,
      cycle,
      returnTo = '/settings/billing',
    }: {
      plan: string
      cycle: BillingCycle
      returnTo?: string
    }) => {
      if (!orgId) throw new Error('No active organization')
      const promoCode = readPromoCode(window.location.search)
      const response = await api.post<{ checkout_url: string }>(
        `/subscriptions/organizations/${orgId}/checkout`,
        {
          plan,
          cycle,
          return_to: returnTo,
          ...(promoCode ? { promotion_code: promoCode } : {}),
        }
      )
      return response.data
    },
    onSuccess: (data) => {
      if (data.checkout_url) {
        window.location.href = data.checkout_url
      }
    },
    onError: (error) => {
      toast.error(
        extractErrorDetail(
          error,
          t(
            'pricing.errors.checkoutFailed',
            'Failed to start checkout. Please try again.'
          )
        )
      )
    },
  })

  const previewPlanChangeMutation = useMutation({
    mutationFn: async ({
      plan,
      cycle,
    }: {
      plan: string
      planDisplayName: string
      cycle: BillingCycle
    }) => {
      if (!orgId) throw new Error('No active organization')
      const response = await api.post<PlanChangePreview>(
        `/subscriptions/organizations/${orgId}/change-plan/preview`,
        { plan, cycle }
      )
      return {
        planName: plan,
        planDisplayName: plan,
        cycle,
        preview: response.data,
      }
    },
    onSuccess: (result, variables) => {
      if (result.preview.change === 'same') {
        toast.info(
          t('billing.alreadyOnPlan', 'You are already on this plan and cycle.')
        )
        return
      }
      setPendingPlanChange({
        planName: variables.plan,
        planDisplayName: variables.planDisplayName,
        cycle: variables.cycle,
        preview: result.preview,
      })
    },
    onError: (error) => {
      toast.error(
        extractErrorDetail(
          error,
          t(
            'billing.errors.previewFailed',
            'Could not calculate plan change preview.'
          )
        )
      )
    },
  })

  const changePlanMutation = useMutation({
    mutationFn: async ({
      plan,
      cycle,
    }: {
      plan: string
      cycle: BillingCycle
    }) => {
      if (!orgId) throw new Error('No active organization')
      const response = await api.post<PlanChangeResult>(
        `/subscriptions/organizations/${orgId}/change-plan`,
        { plan, cycle }
      )
      return response.data
    },
    onSuccess: (result) => {
      setPendingPlanChange(null)
      invalidateBilling()
      if (result.result === 'scheduled') {
        toast.success(
          t(
            'billing.planChangeScheduled',
            'Plan change scheduled for the end of your current billing period.'
          )
        )
      } else if (result.result === 'payment_pending') {
        toast.info(
          t(
            'billing.planChangePendingPayment',
            'Plan updated. Please complete payment confirmation if prompted.'
          )
        )
      } else {
        toast.success(
          t('billing.planChangeSuccess', 'Subscription plan updated.')
        )
      }
    },
    onError: (error) => {
      toast.error(
        extractErrorDetail(
          error,
          t('billing.errors.changePlanFailed', 'Failed to change plan.')
        )
      )
    },
  })

  const portalMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error('No active organization')
      const response = await api.post<{ portal_url: string }>(
        `/subscriptions/organizations/${orgId}/portal`,
        null,
        { params: { return_url: window.location.href } }
      )
      return response.data
    },
    onSuccess: (data) => {
      if (data.portal_url) {
        window.location.href = data.portal_url
      }
    },
    onError: (error) => {
      toast.error(
        extractErrorDetail(
          error,
          t('billing.errors.portalFailed', 'Failed to open billing portal')
        )
      )
    },
  })

  return {
    checkoutMutation,
    previewPlanChangeMutation,
    changePlanMutation,
    portalMutation,
    pendingPlanChange,
    clearPendingPlanChange: () => setPendingPlanChange(null),
    invalidateBilling,
  }
}
