import { describe, expect, it } from 'vitest'
import { activeNavHref } from './active-nav-href'

describe('activeNavHref', () => {
  const hrefs = [
    '/settings',
    '/settings/security',
    '/settings/appearance',
    '/settings/notifications',
    '/settings/billing',
    '/settings/billing-info',
  ]

  it('matches exact routes and strips trailing slashes', () => {
    expect(activeNavHref('/settings', hrefs)).toBe('/settings')
    expect(activeNavHref('/settings/', hrefs)).toBe('/settings')
    expect(activeNavHref('/settings/security', hrefs)).toBe(
      '/settings/security'
    )
  })

  it('prefers the longest matching prefix for nested routes', () => {
    expect(activeNavHref('/settings/billing/invoices', hrefs)).toBe(
      '/settings/billing'
    )
  })

  it('does not treat similarly prefixed siblings as children', () => {
    expect(activeNavHref('/settings/billing-info', hrefs)).toBe(
      '/settings/billing-info'
    )
    expect(
      activeNavHref('/settings/billing-info', [
        '/settings',
        '/settings/billing',
      ])
    ).toBe('/settings')
  })
})
