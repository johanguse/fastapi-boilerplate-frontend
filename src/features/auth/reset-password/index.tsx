import { Link, useSearch } from '@tanstack/react-router'
import { AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'
import { AuthCard, AuthStatusBadge } from '../components/auth-surface'
import { ResetPasswordForm } from './components/reset-password-form'

export function ResetPassword() {
  const { t } = useTranslation()
  const { token } = useSearch({ from: '/(auth)/reset-password' }) as {
    token?: string
  }

  if (!token) {
    return (
      <AuthLayout variant='focused'>
        <AuthCard>
          <CardHeader className='space-y-1.5 text-center'>
            <AuthStatusBadge tone='destructive'>
              <AlertCircle className='size-6' aria-hidden='true' />
            </AuthStatusBadge>
            <CardTitle className='text-xl tracking-tight'>
              {t('auth.resetPasswordTitle', 'Reset Password')}
            </CardTitle>
            <CardDescription>
              {t(
                'auth.resetPasswordNoToken',
                'Invalid or missing reset token. Please request a new password reset link.'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-2'>
            <Button asChild>
              <Link to='/forgot-password'>
                {t('auth.requestNewResetLink', 'Request a new reset link')}
              </Link>
            </Button>
            <Button asChild variant='ghost' size='sm'>
              <Link to='/sign-in'>
                {t('auth.backToSignIn', 'Back to sign in')}
              </Link>
            </Button>
          </CardContent>
        </AuthCard>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout variant='focused'>
      <AuthCard>
        <CardHeader className='space-y-1.5'>
          <CardTitle className='text-xl tracking-tight'>
            {t('auth.resetPasswordTitle', 'Reset Password')}
          </CardTitle>
          <CardDescription>
            {t(
              'auth.resetPasswordDescription',
              'Enter your new password below.'
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResetPasswordForm token={token} />
        </CardContent>
      </AuthCard>
    </AuthLayout>
  )
}
