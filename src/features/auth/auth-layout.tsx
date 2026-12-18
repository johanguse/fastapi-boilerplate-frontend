import { Layers, ShieldCheck, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeSwitch } from '@/components/theme-switch'

type AuthLayoutProps = {
  readonly children: React.ReactNode
  /**
   * `split` pairs the form with a neutral showcase panel on large screens
   * (sign-in, sign-up). `focused` is a single centered column for transactional
   * screens (forgot password, reset password, verify email, OTP).
   */
  readonly variant?: 'split' | 'focused'
}

/** Subtle architectural grid texture bound to the active theme border token. */
const gridTexture = {
  backgroundImage:
    'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
  backgroundSize: '2.25rem 2.25rem',
}

function AppMark({ className = 'size-6' }: { readonly className?: string }) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
      aria-hidden='true'
    >
      <path d='M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3' />
    </svg>
  )
}

function ShowcasePanel() {
  const { t } = useTranslation()

  const highlights = [
    {
      icon: ShieldCheck,
      title: t(
        'auth.showcase.securityTitle',
        'Production-ready authentication'
      ),
      body: t(
        'auth.showcase.securityBody',
        'Email, password, OTP, social OAuth, CSRF protection, and role-based access out of the box.'
      ),
    },
    {
      icon: Layers,
      title: t('auth.showcase.workspaceTitle', 'Multi-tenant workspaces'),
      body: t(
        'auth.showcase.workspaceBody',
        'Organizations, invitations, team roles, and billing scopes built in from day one.'
      ),
    },
    {
      icon: Sparkles,
      title: t('auth.showcase.billingTitle', 'Subscriptions & usage billing'),
      body: t(
        'auth.showcase.billingBody',
        'Stripe checkout, customer portal, plan upgrades, and idempotent webhooks ready to ship.'
      ),
    },
  ]

  return (
    <aside className='relative hidden overflow-hidden border-border border-e bg-muted/45 lg:order-first lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14 dark:bg-card/40'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 opacity-50 dark:opacity-25'
        style={gridTexture}
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary'
      />

      {/* Brand lockup */}
      <div className='relative flex items-center justify-between gap-4'>
        <div className='inline-flex items-center gap-2.5 font-semibold text-foreground text-lg'>
          <AppMark className='size-6 text-primary' />
          <span>{t('common.appName', 'SaaS Starter')}</span>
        </div>
        <span className='rounded-full border border-border bg-background/80 px-2.5 py-1 font-mono text-[0.6875rem] text-foreground/75 uppercase tracking-[0.12em]'>
          {t('auth.showcase.badge', 'Workspace')}
        </span>
      </div>

      {/* Main showcase */}
      <div className='relative my-auto py-8'>
        <div className='max-w-lg'>
          <h2 className='text-balance font-semibold text-3xl text-foreground leading-[1.12] tracking-[-0.025em] xl:text-[2.125rem]'>
            {t(
              'auth.showcase.headline',
              'Everything your team needs to build and ship faster.'
            )}
          </h2>

          <ul className='mt-8 border-border border-t'>
            {highlights.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className='grid grid-cols-[1.75rem_1fr] items-start gap-3 border-border border-b py-4'
              >
                <span className='mt-0.5 flex size-6 items-center justify-center rounded-md border border-border bg-background text-primary'>
                  <Icon className='size-3.5' aria-hidden='true' />
                </span>
                <div>
                  <p className='font-medium text-foreground text-sm leading-snug'>
                    {title}
                  </p>
                  <p className='mt-0.5 text-foreground/70 text-xs leading-relaxed'>
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className='relative font-mono text-[0.6875rem] text-foreground/70 uppercase tracking-[0.1em]'>
        {t(
          'auth.showcase.footnote',
          'Secure · Multi-tenant · Ready for production'
        )}
      </p>
    </aside>
  )
}

export function AuthLayout({
  children,
  variant = 'focused',
}: Readonly<AuthLayoutProps>) {
  const { t } = useTranslation()
  const isSplit = variant === 'split'

  const formColumn = (
    <div className='relative flex min-h-svh flex-col justify-between px-5 py-8 sm:px-8 sm:py-10'>
      {!isSplit && (
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary'
        />
      )}

      <div className='my-auto flex flex-col justify-center py-4'>
        <div className='mx-auto w-full max-w-[26rem] animate-in fade-in slide-in-from-bottom-2 duration-300'>
          <div
            className={
              isSplit
                ? 'mb-7 flex flex-col items-center gap-2 text-center lg:hidden'
                : 'mb-7 flex flex-col items-center gap-2 text-center'
            }
          >
            <div className='inline-flex items-center gap-2 font-semibold text-foreground text-xl'>
              <AppMark className='size-6 text-primary' />
              <span>{t('common.appName', 'SaaS Starter')}</span>
            </div>
          </div>

          {children}
        </div>
      </div>

      <footer className='mx-auto mt-6 flex w-full max-w-[26rem] items-center justify-center gap-3 pt-2'>
        <ThemeSwitch />
        <LanguageSwitcher />
      </footer>
    </div>
  )

  if (!isSplit) {
    return (
      <div className='relative min-h-svh bg-background'>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 opacity-30 dark:opacity-15'
          style={gridTexture}
        />
        {formColumn}
      </div>
    )
  }

  // Form comes first in DOM order for keyboard/screen-reader users;
  // `lg:order-first` positions the showcase panel on the left visually.
  return (
    <div className='grid min-h-svh bg-background lg:grid-cols-[1.15fr_1fr] xl:grid-cols-[1.25fr_1fr]'>
      {formColumn}
      <ShowcasePanel />
    </div>
  )
}
