import { afterEach, describe, expect, it, vi } from 'vitest'
import { lookupBrazilianPostalCode } from './brazilian-postal-code'

describe('lookupBrazilianPostalCode', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns null without calling fetch for non-8-digit input', async () => {
    const spy = vi.spyOn(globalThis, 'fetch')
    expect(await lookupBrazilianPostalCode('1234')).toBeNull()
    expect(spy).not.toHaveBeenCalled()
  })

  it('parses a valid ViaCEP response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          logradouro: 'Avenida Paulista',
          bairro: 'Bela Vista',
          localidade: 'São Paulo',
          uf: 'SP',
          ibge: '3550308',
        }),
        { status: 200 }
      )
    )

    const result = await lookupBrazilianPostalCode('01310-100')
    expect(result).toEqual({
      street: 'Avenida Paulista',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      cityCode: 3550308,
    })
  })

  it('returns null when ViaCEP responds with erro: true', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ erro: true }), { status: 200 })
    )
    expect(await lookupBrazilianPostalCode('00000-000')).toBeNull()
  })
})
