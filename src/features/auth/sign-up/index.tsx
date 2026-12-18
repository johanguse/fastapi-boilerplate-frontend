import { Link, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PromoCodeBadge } from '@/features/billing/components/promo-code-badge'
import { AuthLayout } from '../auth-layout'
import { AuthCard } from '../components/auth-surface'
import { SignUpForm } from './components/sign-up-form'

export function SignUp() {
  const { t } = useTranslation()
  const { email, redirect } = useSearch({ from: '/(auth)/sign-up' })

  return (
    <AuthLayout variant='split'>
      <AuthCard>
        <CardHeader className='space-y-1.5'>
          <PromoCodeBadge className='mb-1 w-fit' />
          <CardTitle className='text-xl tracking-tight'>
            {t('auth.signUpTitle', 'Sign Up')}
          </CardTitle>
          <CardDescription>
            {t('auth.signUpDescription', 'Create your account below.')}{' '}
            <span className='block pt-1'>
              {t('auth.signUpAlreadyHaveAccount', 'Already have an account?')}{' '}
              <Link
                to='/sign-in'
                search={redirect ? { redirect } : undefined}
                className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
              >
                {t('auth.signIn', 'Sign In')}
              </Link>
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignUpForm defaultEmail={email} redirectTo={redirect} />
        </CardContent>
        <CardFooter>
          <p className='w-full px-4 text-center text-muted-foreground text-xs'>
            {t(
              'auth.signUpByCreating',
              'By creating an account, you agree to our'
            )}{' '}
            <a
              href='/terms'
              className='underline underline-offset-4 hover:text-primary'
            >
              {t('auth.terms', 'Terms of Service')}
            </a>{' '}
            {t('auth.and', 'and')}{' '}
            <a
              href='/privacy'
              className='underline underline-offset-4 hover:text-primary'
            >
              {t('auth.privacy', 'Privacy Policy')}
            </a>
            .
          </p>
        </CardFooter>
      </AuthCard>
    </AuthLayout>
  )
}
