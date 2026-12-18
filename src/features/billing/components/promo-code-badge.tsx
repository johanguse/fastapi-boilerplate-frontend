import { Tag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  readPromoCode,
  storePromoCode,
} from '@/features/billing/lib/promo-code'
import { cn } from '@/lib/utils'

interface PromoCodeBadgeProps {
  readonly className?: string
}

/** Shows a subtle pill when a promotion code was captured from a landing/referral URL. */
export function PromoCodeBadge({ className }: PromoCodeBadgeProps) {
  const { t } = useTranslation()
  const [code, setCode] = useState<string | null>(null)

  useEffect(() => {
    const search = window.location.search
    storePromoCode(search)
    setCode(readPromoCode(search))
  }, [])

  if (!code) return null

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 font-medium text-primary text-xs',
        className
      )}
    >
      <Tag className='size-3.5 shrink-0' aria-hidden='true' />
      <span>
        {t('billing.promoCodeApplied', 'Promo code {{code}} will be applied', {
          code,
        })}
      </span>
    </div>
  )
}
