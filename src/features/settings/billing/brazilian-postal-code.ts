export interface BrazilianPostalCodeAddress {
  street: string
  neighborhood: string
  city: string
  state: string
  cityCode: number | null
}

/**
 * Looks up a Brazilian 8-digit CEP via ViaCEP to auto-fill street/city/state
 * on billing forms when `country === 'BR'`. Returns `null` on invalid length,
 * network error, or unknown CEP.
 */
export async function lookupBrazilianPostalCode(
  postalCode: string,
  signal?: AbortSignal
): Promise<BrazilianPostalCodeAddress | null> {
  const cep = postalCode.replace(/\D/g, '')
  if (cep.length !== 8) return null

  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal,
    })
    if (!response.ok) return null

    const data = (await response.json()) as {
      logradouro?: string
      bairro?: string
      localidade?: string
      uf?: string
      ibge?: string
      erro?: boolean
    }
    if (data.erro) return null

    const cityCode = Number.parseInt(data.ibge ?? '', 10)
    return {
      street: data.logradouro ?? '',
      neighborhood: data.bairro ?? '',
      city: data.localidade ?? '',
      state: data.uf ?? '',
      cityCode: Number.isNaN(cityCode) ? null : cityCode,
    }
  } catch {
    return null
  }
}
