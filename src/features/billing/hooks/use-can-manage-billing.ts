import { useOrganizations } from '@/hooks/use-organizations'

/**
 * Billing (plans, invoices, fiscal/tax info) is restricted to organization
 * owners and admins — both in the UI and on the server.
 * Both backends return the caller's role under `metadata.role`.
 */
export function useCanManageBilling(): {
  role: string | undefined
  canManageBilling: boolean
  /** True until the org list has resolved — avoids a premature "no access". */
  isLoading: boolean
} {
  const { activeOrganization, isLoading } = useOrganizations()
  const role = activeOrganization?.metadata?.role as string | undefined
  return {
    role,
    canManageBilling: role === 'owner' || role === 'admin',
    isLoading,
  }
}
