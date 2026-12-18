import { useNavigate } from '@tanstack/react-router'
import { Loader2, Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '@/features/auth/auth-layout'
import {
  AuthCard,
  AuthStatusBadge,
} from '@/features/auth/components/auth-surface'
import { authApi } from '@/lib/api'
import { safeRedirectPath } from '@/lib/auth-gate'
import { useAuthStore } from '@/stores/auth-store'

const RESEND_COOLDOWN_SECONDS = 60
const POLL_INTERVAL_MS = 5000

interface VerifyRequiredProps {
  readonly redirectTo?: string
}

/**
 * Email verification waiting screen that detects verification performed in
 * another tab or on another device while the tab is visible.
 */
export function VerifyRequired({ redirectTo }: VerifyRequiredProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const checkSession = useAuthStore((state) => state.checkSession)
  const logout = useAuthStore((state) => state.logout)
  const [cooldown, setCooldown] = useState(0)
  const [isResending, setIsResending] = useState(false)
  const [isChecking, setIsChecking] = useState(false)
  const destination = safeRedirectPath(redirectTo, '/')
  const isVerified = user?.emailVerified === true || user?.is_verified === true

  useEffect(() => {
    let cancelled = false
    void checkSession().then(() => {
      if (cancelled || useAuthStore.getState().user) return
      navigate({ to: '/sign-in', search: { redirect: destination } })
    })
    return () => {
      cancelled = true
    }
  }, [checkSession, navigate, destination])

  useEffect(() => {
    if (!isVerified) return
    toast.success(t('auth.verifyRequired.verified', 'Email verified'))
    navigate({ href: destination, replace: true })
  }, [isVerified, navigate, destination, t])

  useEffect(() => {
    if (isVerified) return
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void checkSession()
    }, POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [isVerified, checkSession])

  useEffect(() => {
    if (cooldown <= 0) return
    const id = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  const email = user?.email ?? ''

  const handleResend = async () => {
    if (!email) return
    setIsResending(true)
    try {
      await authApi.requestVerifyToken(email)
      setCooldown(RESEND_COOLDOWN_SECONDS)
      toast.success(
        t('auth.verifyRequired.resent', 'Verification email sent'),
        {
          description: t(
            'auth.verifyRequired.resentDescription',
            'Check {{email}} for the new link.',
            { email }
          ),
        }
      )
    } catch {
      toast.error(
        t(
          'auth.verifyRequired.resendFailed',
          'Could not send the email. Please try again in a minute.'
        )
      )
    } finally {
      setIsResending(false)
    }
  }

  const handleCheck = async () => {
    setIsChecking(true)
    try {
      await checkSession()
      const latest = useAuthStore.getState().user
      if (latest?.emailVerified !== true && latest?.is_verified !== true) {
        toast.info(
          t(
            'auth.verifyRequired.notYet',
            'Not verified yet. Open the link in the email first.'
          )
        )
      }
    } finally {
      setIsChecking(false)
    }
  }

  const handleStartOver = async () => {
    await logout()
    navigate({ to: '/sign-up' })
  }

  return (
    <AuthLayout variant='focused'>
      <AuthCard>
        <CardHeader className='items-center text-center'>
          <AuthStatusBadge tone='primary'>
            <Mail className='size-6' aria-hidden='true' />
          </AuthStatusBadge>
          <CardTitle className='text-xl tracking-tight'>
            <h1>{t('auth.verifyRequired.title', 'Verify your email')}</h1>
          </CardTitle>
          <CardDescription className='text-balance'>
            {t(
              'auth.verifyRequired.description',
              'We sent a verification link to {{email}}. Open it to continue.',
              { email }
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className='space-y-3 text-center text-muted-foreground text-sm'>
          {email && (
            <div className='rounded-lg border border-border bg-muted/50 px-3 py-2 font-mono text-foreground text-xs'>
              {email}
            </div>
          )}
          <p className='leading-relaxed'>
            {t(
              'auth.verifyRequired.why',
              'Confirming your address keeps your account secure and ensures receipts reach you.'
            )}
          </p>
          <p className='text-xs'>
            {t(
              'auth.verifyRequired.spamHint',
              "Can't find it? Check your spam folder."
            )}
          </p>
        </CardContent>

        <CardFooter className='flex flex-col gap-2.5'>
          <Button
            size='lg'
            className='w-full'
            onClick={handleCheck}
            disabled={isChecking}
          >
            {isChecking && (
              <Loader2 className='size-4 animate-spin' aria-hidden='true' />
            )}
            {t('auth.verifyRequired.continue', "I've verified my email")}
          </Button>
          <Button
            variant='outline'
            size='lg'
            className='w-full'
            onClick={handleResend}
            disabled={isResending || cooldown > 0 || !email}
          >
            {isResending && (
              <Loader2 className='size-4 animate-spin' aria-hidden='true' />
            )}
            {cooldown > 0
              ? t('auth.verifyRequired.resendIn', 'Resend in {{seconds}}s', {
                  seconds: cooldown,
                })
              : t('auth.verifyRequired.resend', 'Resend email')}
          </Button>
          <button
            type='button'
            onClick={handleStartOver}
            className='mt-1 text-muted-foreground text-xs underline underline-offset-4 transition-colors hover:text-foreground'
          >
            {t('auth.verifyRequired.wrongEmail', 'Wrong address? Start over')}
          </button>
        </CardFooter>
      </AuthCard>
    </AuthLayout>
  )
}
