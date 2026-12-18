import { useMutation } from '@tanstack/react-query'
import { AlertCircle, Mail, RefreshCw, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { formatTime, useTimer } from '@/hooks/use-timer'
import { authApi } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth-store'

interface EmailVerificationBannerProps {
  readonly email?: string
  readonly className?: string
}

export function EmailVerificationBanner({
  email,
  className,
}: EmailVerificationBannerProps) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [canResend, setCanResend] = useState(true)
  const [dismissed, setDismissed] = useState(false)

  const targetEmail = email || user?.email

  const timer = useTimer(60, {
    onComplete: () => {
      setCanResend(true)
    },
  })

  const resendMutation = useMutation({
    mutationFn: async () => {
      if (!targetEmail) {
        throw new Error('No email address found')
      }
      return authApi.requestVerifyToken(targetEmail)
    },
    onSuccess: () => {
      toast.success(
        t(
          'auth.emailVerification.resent',
          'Verification email sent! Please check your inbox.'
        )
      )
      setCanResend(false)
      timer.reset()
      timer.start()
    },
    onError: (error: Error) => {
      toast.error(
        error.message ||
          t(
            'auth.emailVerification.resendFailed',
            'Failed to resend verification email'
          )
      )
    },
  })

  const handleResend = () => {
    if (!canResend) {
      toast.error(
        t(
          'auth.emailVerification.rateLimited',
          'Please wait {{time}} before requesting another verification email',
          { time: formatTime(timer.timeLeft) }
        )
      )
      return
    }
    resendMutation.mutate()
  }

  const isVerified = user?.is_verified || user?.emailVerified
  if (!user || isVerified || dismissed) {
    return null
  }

  return (
    <Alert
      variant='default'
      className={cn(
        'relative border-warning/40 bg-warning/10 pr-10 text-foreground',
        className
      )}
    >
      <AlertCircle className='h-4 w-4 text-warning' />
      <AlertTitle>
        {t('auth.emailVerification.bannerTitle', 'Email Verification Required')}
      </AlertTitle>
      <AlertDescription className='flex flex-col gap-3 text-muted-foreground sm:flex-row sm:items-center sm:justify-between'>
        <p>
          {t(
            'auth.emailVerification.bannerDescription',
            'Please verify your email address to unlock all features. Check your inbox for the verification link.'
          )}
        </p>
        <div className='flex shrink-0 flex-wrap items-center gap-2'>
          <Button
            size='sm'
            variant='outline'
            onClick={handleResend}
            disabled={resendMutation.isPending || !canResend}
          >
            {resendMutation.isPending ? (
              <>
                <RefreshCw className='mr-2 h-3.5 w-3.5 animate-spin' />
                {t('auth.emailVerification.sending', 'Sending...')}
              </>
            ) : (
              <>
                <Mail className='mr-2 h-3.5 w-3.5' />
                {t('auth.emailVerification.resendButton', 'Resend Email')}
              </>
            )}
          </Button>
          {!canResend && (
            <span className='text-muted-foreground text-xs'>
              {t('auth.emailVerification.nextRequest', 'Next request in')}:{' '}
              <span className='font-mono font-semibold tabular-nums'>
                {formatTime(timer.timeLeft)}
              </span>
            </span>
          )}
        </div>
      </AlertDescription>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        onClick={() => setDismissed(true)}
        className='absolute top-2.5 right-2.5 size-7 text-muted-foreground hover:text-foreground'
      >
        <X className='size-4' />
        <span className='sr-only'>{t('common.dismiss', 'Dismiss')}</span>
      </Button>
    </Alert>
  )
}
