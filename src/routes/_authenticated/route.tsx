import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { storePlanSelection } from '@/features/billing/lib/plan-selection'
import { storePromoCode } from '@/features/billing/lib/promo-code'
import { needsOnboardingRedirect, needsSessionRehydrate } from '@/lib/auth-gate'
import { useAuthStore } from '@/stores/auth-store'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    storePlanSelection(location.searchStr)
    storePromoCode(location.searchStr)

    const authStore = useAuthStore.getState()
    if (needsSessionRehydrate(authStore.user, authStore.isInitialized)) {
      await authStore.checkSession()
    }

    const { user } = useAuthStore.getState()

    if (!user) {
      throw redirect({
        to: '/sign-in',
        search: {
          redirect: location.href,
        },
      })
    }

    if (needsOnboardingRedirect(user, location.pathname)) {
      throw redirect({
        to: '/onboarding',
      })
    }
  },
  component: AuthenticatedLayout,
})
