import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearPlanSelection,
  parsePlanSelection,
  readPlanSelection,
  storePlanSelection,
} from './plan-selection'

describe('plan-selection persistence', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('parses valid plan and monthly/annual/yearly billing params', () => {
    expect(parsePlanSelection('?plan=pro&billing=monthly')).toEqual({
      plan: 'pro',
      billing: 'monthly',
    })
    expect(parsePlanSelection('?plan=business&billing=annual')).toEqual({
      plan: 'business',
      billing: 'yearly',
    })
    expect(parsePlanSelection('?plan=starter')).toEqual({
      plan: 'starter',
      billing: 'monthly',
    })
    expect(parsePlanSelection('?plan=unknown')).toBeNull()
  })

  it('stores, reads, and clears selections across redirects', () => {
    storePlanSelection('?plan=pro&billing=yearly')
    expect(readPlanSelection()).toEqual({ plan: 'pro', billing: 'yearly' })

    // Direct URL takes precedence over stored value
    expect(readPlanSelection('?plan=starter&billing=monthly')).toEqual({
      plan: 'starter',
      billing: 'monthly',
    })

    clearPlanSelection()
    expect(readPlanSelection()).toBeNull()
  })
})
