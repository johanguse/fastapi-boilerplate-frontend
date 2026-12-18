import { describe, expect, it } from 'vitest'
import { type ActiveCandidate, isNavItemActive } from './nav-active'

describe('isNavItemActive', () => {
  it('matches exact routes and strips query strings by default', () => {
    const item: ActiveCandidate = { url: '/settings/billing' }
    expect(isNavItemActive(item, '/settings/billing')).toBe(true)
    expect(isNavItemActive(item, '/settings/billing?success=true')).toBe(true)
    expect(isNavItemActive(item, '/settings/security')).toBe(false)
  })

  it('supports matchPrefix without bleeding across similarly named siblings', () => {
    const billing: ActiveCandidate = {
      url: '/settings/billing',
      matchPrefix: true,
    }
    expect(isNavItemActive(billing, '/settings/billing')).toBe(true)
    expect(isNavItemActive(billing, '/settings/billing/invoices')).toBe(true)
    expect(isNavItemActive(billing, '/settings/billing-info')).toBe(false)
  })

  it('respects exclude rules over matchPrefix and matchPaths', () => {
    const settings: ActiveCandidate = {
      url: '/settings',
      matchPrefix: true,
      exclude: ['/settings/billing'],
    }
    expect(isNavItemActive(settings, '/settings/appearance')).toBe(true)
    expect(isNavItemActive(settings, '/settings/billing')).toBe(false)
    expect(isNavItemActive(settings, '/settings/billing/invoices')).toBe(false)
  })

  it('disambiguates sibling items sharing a path by search params', () => {
    const overview: ActiveCandidate = { url: '/reports' }
    const exportsTab: ActiveCandidate = {
      url: '/reports',
      search: { tab: 'exports' },
    }
    const siblings = [overview, exportsTab]

    expect(isNavItemActive(overview, '/reports', {}, siblings)).toBe(true)
    expect(isNavItemActive(exportsTab, '/reports', {}, siblings)).toBe(false)

    expect(
      isNavItemActive(
        overview,
        '/reports?tab=exports',
        { tab: 'exports' },
        siblings
      )
    ).toBe(false)
    expect(
      isNavItemActive(
        exportsTab,
        '/reports?tab=exports',
        { tab: 'exports' },
        siblings
      )
    ).toBe(true)
  })

  it('matches multi-path sections via matchPaths', () => {
    const aiSection: ActiveCandidate = {
      url: '/ai-documents',
      matchPaths: ['/ai-documents', '/ai-content', '/ai-analytics'],
    }
    expect(isNavItemActive(aiSection, '/ai-content/new')).toBe(true)
    expect(isNavItemActive(aiSection, '/dashboard')).toBe(false)
  })
})
