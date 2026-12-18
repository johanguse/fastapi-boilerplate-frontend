import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'
import { AuthCard } from '../components/auth-surface'
import { ForgotPasswordForm } from './components/forgot-password-form'

export function ForgotPassword() {
  const { t } = useTranslation()

  return (
    <AuthLayout variant='focused'>
      <AuthCard>
        <CardHeader className='space-y-1.5'>
          <CardTitle className='text-xl tracking-tight'>
            {t('auth.forgotPasswordTitle', 'Forgot Password')}
          </CardTitle>
          <CardDescription>
            {t(
              'auth.forgotPasswordDescription',
              'Enter your email to reset your password.'
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ForgotPasswordForm />
        </CardContent>
        <CardFooter>
          <p className='mx-auto text-balance px-4 text-center text-muted-foreground text-sm'>
            {t('auth.rememberedPassword', 'Remembered your password?')}{' '}
            <Link
              to='/sign-in'
              className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
            >
              {t('auth.signIn', 'Sign In')}
            </Link>
          </p>
        </CardFooter>
      </AuthCard>
    </AuthLayout>
  )
}
