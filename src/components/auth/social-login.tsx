import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { authApi } from '@/lib/api'
import { signIn } from '@/lib/auth'
import { safeRedirectPath } from '@/lib/auth-gate'
import { cn } from '@/lib/utils'

interface SocialLoginProps {
  readonly className?: string
  readonly redirectTo?: string
  /**
   * Place the divider below the social buttons when social sign-in leads the
   * form (`bottom`), or above them when email/password comes first (`top`).
   */
  readonly dividerPosition?: 'top' | 'bottom'
}

const GoogleIcon = () => (
  <svg className='size-4 shrink-0' viewBox='0 0 24 24' aria-hidden='true'>
    <path
      fill='#4285F4'
      d='M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z'
    />
    <path
      fill='#34A853'
      d='M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
    />
    <path
      fill='#FBBC05'
      d='M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z'
    />
    <path
      fill='#EA4335'
      d='M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'
    />
  </svg>
)

const GitHubIcon = () => (
  <svg
    className='size-4 shrink-0'
    fill='currentColor'
    viewBox='0 0 24 24'
    aria-hidden='true'
  >
    <path d='M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z' />
  </svg>
)

const MicrosoftIcon = () => (
  <svg
    className='size-4 shrink-0'
    fill='currentColor'
    viewBox='0 0 24 24'
    aria-hidden='true'
  >
    <path d='M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zM24 11.4H12.6V0H24v11.4z' />
  </svg>
)

const AppleIcon = () => (
  <svg
    className='size-4 shrink-0'
    fill='currentColor'
    viewBox='0 0 24 24'
    aria-hidden='true'
  >
    <path d='M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701' />
  </svg>
)

export const socialProviders = [
  { id: 'google', name: 'Google', Icon: GoogleIcon },
  { id: 'github', name: 'GitHub', Icon: GitHubIcon },
  { id: 'microsoft', name: 'Microsoft', Icon: MicrosoftIcon },
  { id: 'apple', name: 'Apple', Icon: AppleIcon },
] as const

export type SocialProviderId = (typeof socialProviders)[number]['id']

const ERROR_CODES = [
  'invalid_state',
  'access_denied',
  'provider_unavailable',
  'exchange_failed',
  'profile_failed',
  'email_not_verified',
  'account_disabled',
  'server_error',
] as const

function useEnabledProviders() {
  return useQuery({
    queryKey: ['auth', 'oauth-providers'],
    queryFn: async () => {
      const providers = await authApi.getOAuthProviders()
      return providers
        .filter((p) => p.enabled)
        .map((p) => p.id as SocialProviderId)
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
}

export function SocialLogin({
  className,
  redirectTo,
  dividerPosition = 'bottom',
}: SocialLoginProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const { data: enabled } = useEnabledProviders()

  // Surface OAuth callback failures returned via `?error=` and clean the URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('error')
    if (!code) return
    const known = (ERROR_CODES as readonly string[]).includes(code)
    toast.error(
      known
        ? t(
            `auth.socialLogin.errors.${code}`,
            'Sign-in with the provider failed. Please try again.'
          )
        : t(
            'auth.socialLogin.errors.server_error',
            'Sign-in with the provider failed. Please try again.'
          )
    )
    params.delete('error')
    const query = params.toString()
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    )
  }, [t])

  const handleSocialLogin = async (providerId: SocialProviderId) => {
    setLoading((prev) => ({ ...prev, [providerId]: true }))

    try {
      const safeTarget = safeRedirectPath(redirectTo, '/')
      const result = await signIn.social({
        provider: providerId,
        callbackURL: `${window.location.origin}${safeTarget}`,
      })

      if (result.error) {
        toast.error(
          t(
            'auth.socialLogin.error.description',
            'Login failed with {{provider}}',
            { provider: providerId }
          )
        )
      }
    } catch {
      toast.error(
        t(
          'auth.socialLogin.error.description',
          'Login failed with {{provider}}',
          { provider: providerId }
        )
      )
    } finally {
      setLoading((prev) => ({ ...prev, [providerId]: false }))
    }
  }

  const visible = socialProviders.filter(({ id }) => enabled?.includes(id))
  if (visible.length === 0) return null

  const divider = (
    <div className='flex items-center gap-3'>
      <span className='h-px flex-1 bg-border' />
      <span className='font-medium text-[0.6875rem] text-muted-foreground uppercase tracking-[0.12em]'>
        {dividerPosition === 'bottom'
          ? t('auth.socialLogin.dividerEmail', 'or continue with email')
          : t('auth.socialLogin.divider', 'or continue with')}
      </span>
      <span className='h-px flex-1 bg-border' />
    </div>
  )

  const buttons = (
    <div
      className={cn(
        'grid gap-2.5',
        visible.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
      )}
    >
      {visible.map(({ id, name, Icon }) => {
        const isLoading = Boolean(loading[id])
        return (
          <Button
            key={id}
            type='button'
            variant='outline'
            size='lg'
            onClick={() => handleSocialLogin(id)}
            disabled={isLoading}
            aria-busy={isLoading}
            aria-label={t(
              'auth.socialLogin.continueWith',
              'Continue with {{provider}}',
              { provider: name }
            )}
            className='h-10 gap-2 font-medium'
          >
            {isLoading ? (
              <Loader2 className='size-4 animate-spin' aria-hidden='true' />
            ) : (
              <Icon />
            )}
            <span>{name}</span>
          </Button>
        )
      })}
    </div>
  )

  return (
    <div
      className={cn('space-y-4', className)}
      data-testid='social-login-container'
    >
      {dividerPosition === 'top' ? (
        <>
          {divider}
          {buttons}
        </>
      ) : (
        <>
          {buttons}
          {divider}
        </>
      )}
    </div>
  )
}
