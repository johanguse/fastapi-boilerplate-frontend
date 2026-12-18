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
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })
  const { t } = useTranslation()

  return (
    <AuthLayout variant='split'>
      <AuthCard>
        <CardHeader className='space-y-1.5'>
          <PromoCodeBadge className='mb-1 w-fit' />
          <CardTitle className='text-xl tracking-tight'>
            {t('auth.loginTitle', 'Sign In')}
          </CardTitle>
          <CardDescription>
            {t('auth.loginDescription', 'Sign in to your account')}{' '}
            <span className='block pt-1'>
              {t('auth.loginDontHaveAccount', "Don't have an account?")}{' '}
              <Link
                to='/sign-up'
                search={redirect ? { redirect } : undefined}
                className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
              >
                {t('auth.signUp', 'Sign Up')}
              </Link>
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserAuthForm redirectTo={redirect} />
        </CardContent>
        <CardFooter>
          <p className='w-full px-4 text-center text-muted-foreground text-xs'>
            {t('auth.byClickingLogin', 'By clicking login, you agree to our')}{' '}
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
