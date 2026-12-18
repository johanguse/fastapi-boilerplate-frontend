import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { useCanManageBilling } from '../hooks/use-can-manage-billing'

/**
 * Gate billing pages (plans, invoices, billing info) to organization owners
 * and admins. Regular members see a clear access notice instead of broken controls.
 */
export function RequireBillingAccess({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const { canManageBilling, isLoading } = useCanManageBilling()

  if (isLoading) return null

  if (!canManageBilling) {
    return (
      <div className='py-6'>
        <Alert>
          <Lock className='h-4 w-4' />
          <AlertTitle>
            {t('billing.restricted.title', 'Billing is restricted')}
          </AlertTitle>
          <AlertDescription>
            {t(
              'billing.restricted.description',
              'Only organization owners and admins can view billing, plans, and invoices. Contact an owner or admin for access.'
            )}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <>{children}</>
}
