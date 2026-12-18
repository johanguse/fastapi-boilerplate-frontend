import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { clearPlanSelection } from '@/features/billing/lib/plan-selection'
import { clearPromoCode } from '@/features/billing/lib/promo-code'
import { useOrganizations } from '@/hooks/use-organizations'
import { api } from '@/lib/api'

/**
 * Handles the return from Stripe Checkout (`?success=true&session_id=...` or
 * `?subscription=success`): verifies the session with the backend once `orgId`
 * resolves, strips query params so refreshes do not re-trigger, invalidates
 * subscription queries, and reports `isAwaitingActivation` for a brief polling
 * window while webhooks converge.
 */
export function useCheckoutReturn() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { activeOrganization } = useOrganizations()
  const orgId = activeOrganization?.id ?? null
  const [isAwaitingActivation, setIsAwaitingActivation] = useState(false)

  const { mutate: verifyCheckout } = useMutation({
    mutationFn: ({
      organizationId,
      sessionId,
    }: {
      organizationId: string
      sessionId: string
    }) =>
      api.post(
        `/subscriptions/organizations/${organizationId}/verify-checkout`,
        { session_id: sessionId }
      ),
    onSuccess: () => {
      clearPlanSelection()
      clearPromoCode()
      toast.success(
        t('billing.checkoutSuccess', 'Subscription activated. Welcome aboard!')
      )
      setIsAwaitingActivation(true)
      queryClient.invalidateQueries({ queryKey: ['subscription'] })
      queryClient.invalidateQueries({ queryKey: ['subscription-usage'] })
      queryClient.invalidateQueries({ queryKey: ['billing-history'] })
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
    },
    onError: () => {
      toast.error(
        t(
          'billing.checkoutVerifyFailed',
          'Payment completed, but we could not refresh your plan yet. Please reload shortly.'
        )
      )
    },
  })

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const isSuccess =
      params.has('success') || params.get('subscription') === 'success'
    const isCanceled =
      params.has('canceled') || params.get('subscription') === 'canceled'

    let handled = false
    if (isSuccess) {
      const sessionId = params.get('session_id')
      if (sessionId && !orgId) {
        // Wait until activeOrganization resolves before stripping session_id.
        return
      }
      if (sessionId && orgId) {
        verifyCheckout({ organizationId: orgId, sessionId })
      } else {
        clearPlanSelection()
        clearPromoCode()
        setIsAwaitingActivation(true)
        toast.success(
          t(
            'billing.checkoutSuccess',
            'Subscription activated. Welcome aboard!'
          )
        )
      }
      handled = true
    } else if (isCanceled) {
      toast.info(t('billing.checkoutCanceled', 'Checkout was canceled.'))
      handled = true
    }

    if (handled) {
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${window.location.hash}`
      )
    }
  }, [t, orgId, verifyCheckout])

  useEffect(() => {
    if (!isAwaitingActivation) return
    const timer = setTimeout(() => setIsAwaitingActivation(false), 15_000)
    return () => clearTimeout(timer)
  }, [isAwaitingActivation])

  return { isAwaitingActivation }
}
