import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { api } from '@/lib/api'

interface CancelSubscriptionDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly orgId: string | null
  readonly organizationName: string
  readonly onCanceled: () => void
}

/** Accessible confirmation dialog replacing `window.confirm()` for period-end cancellation. */
export function CancelSubscriptionDialog({
  open,
  onOpenChange,
  orgId,
  organizationName,
  onCanceled,
}: CancelSubscriptionDialogProps) {
  const { t } = useTranslation()
  const [isCanceling, setIsCanceling] = useState(false)

  const confirmCancel = async () => {
    if (isCanceling || !orgId) return
    setIsCanceling(true)
    try {
      await api.post(`/subscriptions/organizations/${orgId}/cancel`, null, {
        params: { immediately: false },
      })
      toast.success(
        t(
          'billing.cancelSuccess',
          'Subscription canceled. It will remain active until the end of the billing period.'
        )
      )
      onCanceled()
      onOpenChange(false)
    } catch (error) {
      const detail = (error as { response?: { data?: { detail?: string } } })
        .response?.data?.detail
      toast.error(
        (typeof detail === 'string' ? detail : undefined) ||
          t('billing.errors.cancelFailed', 'Failed to cancel subscription')
      )
    } finally {
      setIsCanceling(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isCanceling) onOpenChange(next)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('billing.cancelDialog.title', 'Cancel subscription?')}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('billing.cancelDialog.description', {
              name: organizationName,
              defaultValue:
                'Your subscription for {{name}} stays active until the end of the current billing period, after which you will be downgraded.',
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isCanceling}>
            {t('billing.cancelDialog.keep', 'Keep subscription')}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              void confirmCancel()
            }}
            disabled={isCanceling}
            className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
          >
            {isCanceling ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                {t('billing.cancelDialog.canceling', 'Canceling...')}
              </>
            ) : (
              t('billing.cancelDialog.confirm', 'Cancel subscription')
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
