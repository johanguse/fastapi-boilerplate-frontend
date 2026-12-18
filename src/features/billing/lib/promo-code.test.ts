import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearPromoCode,
  parsePromoCode,
  readPromoCode,
  storePromoCode,
} from './promo-code'

describe('promo-code persistence', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('extracts coupon/cupom/promo directly or from relative redirect', () => {
    expect(parsePromoCode('?promo=LAUNCH20')).toBe('LAUNCH20')
    expect(parsePromoCode('?coupon=SAVE_10')).toBe('SAVE_10')
    expect(parsePromoCode('?cupom=PROMO-BR')).toBe('PROMO-BR')
    expect(parsePromoCode('?redirect=%2Fpricing%3Fpromo%3DEARLY50')).toBe(
      'EARLY50'
    )
    expect(parsePromoCode('?promo=invalid!code')).toBeNull()
  })

  it('stores, reads, and clears promo codes', () => {
    storePromoCode('?promo=WELCOME25')
    expect(readPromoCode()).toBe('WELCOME25')
    clearPromoCode()
    expect(readPromoCode()).toBeNull()
  })
})
