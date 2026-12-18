import type { User } from '@/lib/auth'

/**
 * Pure decision helpers for the `_authenticated` route gate and auth redirects.
 */

/**
 * Whether the gate should re-hydrate the session from the server before deciding.
 * True when there is no user yet or when `onboarding_completed` is unknown
 * (e.g. partial OAuth/Better Auth responses omit custom flags).
 */
export function needsSessionRehydrate(
  user: User | null,
  isInitialized = true
): boolean {
  return !isInitialized || !user || user.onboarding_completed === undefined
}

/**
 * Whether to send the user into the onboarding wizard. Only redirects on a
 * known `false` flag — never `undefined` — and never when already on `/onboarding`.
 */
export function needsOnboardingRedirect(
  user: Pick<User, 'onboarding_completed'> | null,
  pathname: string
): boolean {
  return (
    user?.onboarding_completed === false && !pathname.startsWith('/onboarding')
  )
}

/**
 * Whether to send an unverified email sign-up to `/verify-required`.
 * Checks both `emailVerified` (Better Auth shape) and `is_verified` (FastAPI shape).
 */
export function needsVerificationRedirect(
  user: Partial<Pick<User, 'emailVerified' | 'is_verified'>> | null,
  pathname: string
): boolean {
  if (!user || pathname.startsWith('/verify-required')) return false
  if (user.emailVerified === false || user.is_verified === false) {
    return true
  }
  return false
}

/**
 * Narrows a `?redirect=` value to a safe same-origin relative path to prevent
 * open redirects (`https://evil.com`, `//evil.com`, `/\evil.com`).
 */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = '/'
): string {
  if (!value) return fallback
  if (!value.startsWith('/')) return fallback
  if (value.startsWith('//')) return fallback
  if (value.includes('\\')) return fallback
  return value
}
