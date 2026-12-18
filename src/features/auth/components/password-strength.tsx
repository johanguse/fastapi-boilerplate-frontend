import { Check, Circle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

const BAR_COLORS = [
  'bg-destructive',
  'bg-warning',
  'bg-primary',
  'bg-success',
] as const

interface PasswordStrengthProps {
  readonly password: string
  readonly className?: string
}

/**
 * Shared, translated password strength meter + requirement checklist used on
 * Sign Up, Reset Password, and Change Password so all flows give identical feedback.
 */
export function PasswordStrength({
  password,
  className,
}: PasswordStrengthProps) {
  const { t } = useTranslation()
  if (!password) return null

  const rules = [
    {
      met: password.length >= 8,
      label: t('auth.passwordRule8Chars', 'At least 8 characters'),
    },
    {
      met: /[A-Z]/.test(password),
      label: t('auth.passwordRuleUppercase', 'One uppercase letter'),
    },
    {
      met: /[0-9]/.test(password),
      label: t('auth.passwordRuleNumber', 'One number'),
    },
  ]

  const strength = rules.filter((r) => r.met).length
  const barColor = BAR_COLORS[strength] ?? 'bg-muted'

  return (
    <div className={cn('mt-2 space-y-2', className)} aria-live='polite'>
      <div className='flex gap-1.5' aria-hidden='true'>
        {rules.map((rule, index) => (
          <div
            key={rule.label}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-200',
              index < strength ? barColor : 'bg-muted'
            )}
          />
        ))}
      </div>
      <ul className='grid gap-1'>
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={cn(
              'flex items-center gap-1.5 text-xs transition-colors',
              rule.met ? 'text-success' : 'text-muted-foreground'
            )}
          >
            {rule.met ? (
              <Check className='size-3.5 shrink-0' aria-hidden='true' />
            ) : (
              <Circle
                className='size-3.5 shrink-0 opacity-60'
                aria-hidden='true'
              />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
