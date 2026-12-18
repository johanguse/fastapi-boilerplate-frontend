import { describe, expect, it } from 'vitest'
import {
  needsOnboardingRedirect,
  needsSessionRehydrate,
  needsVerificationRedirect,
  safeRedirectPath,
} from './auth-gate'

describe('auth-gate helpers', () => {
  describe('safeRedirectPath', () => {
    it('accepts safe relative paths with query strings and hashes', () => {
      expect(safeRedirectPath('/dashboard')).toBe('/dashboard')
      expect(safeRedirectPath('/settings/billing?plan=pro#top')).toBe(
        '/settings/billing?plan=pro#top'
      )
    })

    it('rejects absolute, protocol-relative, and backslash URLs', () => {
      expect(safeRedirectPath('https://evil.com')).toBe('/')
      expect(safeRedirectPath('http://evil.com/path')).toBe('/')
      expect(safeRedirectPath('//evil.com/path')).toBe('/')
      expect(safeRedirectPath('/\\evil.com')).toBe('/')
      expect(safeRedirectPath('evil.com')).toBe('/')
      expect(safeRedirectPath('')).toBe('/')
      expect(safeRedirectPath(undefined, '/home')).toBe('/home')
    })
  })

  describe('needsSessionRehydrate', () => {
    it('returns true when uninitialized, missing user, or missing onboarding flag', () => {
      expect(needsSessionRehydrate(null, false)).toBe(true)
      expect(needsSessionRehydrate(null, true)).toBe(true)
      expect(
        needsSessionRehydrate(
          {
            id: '1',
            email: 'a@b.com',
            name: 'A',
            emailVerified: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          true
        )
      ).toBe(true)
    })

    it('returns false when initialized with known onboarding flag', () => {
      expect(
        needsSessionRehydrate(
          {
            id: '1',
            email: 'a@b.com',
            name: 'A',
            emailVerified: true,
            onboarding_completed: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          true
        )
      ).toBe(false)
    })
  })

  describe('needsOnboardingRedirect', () => {
    it('redirects only when onboarding_completed is explicitly false outside /onboarding', () => {
      expect(
        needsOnboardingRedirect({ onboarding_completed: false }, '/dashboard')
      ).toBe(true)
      expect(
        needsOnboardingRedirect({ onboarding_completed: false }, '/onboarding')
      ).toBe(false)
      expect(
        needsOnboardingRedirect({ onboarding_completed: true }, '/dashboard')
      ).toBe(false)
      expect(needsOnboardingRedirect({}, '/dashboard')).toBe(false)
    })
  })

  describe('needsVerificationRedirect', () => {
    it('redirects unverified users outside /verify-required', () => {
      expect(needsVerificationRedirect({ is_verified: false }, '/')).toBe(true)
      expect(needsVerificationRedirect({ emailVerified: false }, '/')).toBe(
        true
      )
      expect(
        needsVerificationRedirect({ is_verified: false }, '/verify-required')
      ).toBe(false)
      expect(
        needsVerificationRedirect(
          { is_verified: true, emailVerified: true },
          '/'
        )
      ).toBe(false)
    })
  })
})
