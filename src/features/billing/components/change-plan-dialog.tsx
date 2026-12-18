import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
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
import type { PendingPlanChange } from '@/features/billing/hooks/use-billing-page'

interface ChangePlanDialogProps {
  readonly pending: PendingPlanChange | null
  readonly isPending: boolean
  readonly onCancel: () => void
  readonly onConfirm: (pending: PendingPlanChange) => void
}

export function ChangePlanDialog({
  pending,
  isPending,
  onCancel,
  onConfirm,
}: ChangePlanDialogProps) {
  const { t, i18n } = useTranslation()

  if (!pending) return null

  const { preview, planDisplayName, cycle } = pending
  const isDowngrade = preview.change === 'downgrade'
  const effectiveDate = new Date(preview.effective_at).toLocaleDateString(
    i18n.language,
    { year: 'numeric', month: 'long', day: 'numeric' }
  )
  const chargeFormatted = new Intl.NumberFormat(i18n.language, {
    style: 'currency',
    currency: 'USD',
  }).format(Math.max(0, preview.charge_today_cents) / 100)

  return (
    <AlertDialog
      open={Boolean(pending)}
      onOpenChange={(open) => {
        if (!open && !isPending) onCancel()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isDowngrade
              ? t('billing.changePlan.downgradeTitle', 'Schedule downgrade?')
              : t('billing.changePlan.upgradeTitle', 'Confirm plan upgrade')}
          </AlertDialogTitle>
          <AlertDialogDescription className='space-y-2'>
            <span className='block'>
              {isDowngrade
                ? t(
                    'billing.changePlan.downgradeDesc',
                    'Your plan will switch to {{plan}} ({{cycle}}) on {{date}}. You keep your current plan limits until then.',
                    {
                      plan: planDisplayName,
                      cycle,
                      date: effectiveDate,
                    }
                  )
                : t(
                    'billing.changePlan.upgradeDesc',
                    'Switch immediately to {{plan}} ({{cycle}}). Estimated prorated charge today: {{amount}}.',
                    {
                      plan: planDisplayName,
                      cycle,
                      amount: chargeFormatted,
                    }
                  )}
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {t('common.cancel', 'Cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm(pending)
            }}
          >
            {isPending ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                {t('common.saving', 'Saving...')}
              </>
            ) : isDowngrade ? (
              t('billing.changePlan.confirmDowngrade', 'Schedule change')
            ) : (
              t('billing.changePlan.confirmUpgrade', 'Confirm upgrade')
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
