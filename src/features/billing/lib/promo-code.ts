const STORAGE_KEY = 'app:promo-code'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
const QUERY_PARAMS = ['coupon', 'cupom', 'promo'] as const
const PROMO_CODE_RE = /^[a-zA-Z0-9_-]{2,64}$/

function sanitizePromoCode(value: string | null): string | null {
  if (!value) return null
  const trimmed = value.trim()
  return PROMO_CODE_RE.test(trimmed) ? trimmed : null
}

function extractFromParams(params: URLSearchParams): string | null {
  for (const key of QUERY_PARAMS) {
    const code = sanitizePromoCode(params.get(key))
    if (code) return code
  }
  return null
}

export function parsePromoCode(search: string): string | null {
  const params = new URLSearchParams(search)
  const direct = extractFromParams(params)
  if (direct) return direct

  // Also check a relative `redirect` param when bounced through the auth gate
  const redirect = params.get('redirect')
  if (redirect?.startsWith('/')) {
    const queryIndex = redirect.indexOf('?')
    if (queryIndex !== -1) {
      return extractFromParams(
        new URLSearchParams(redirect.slice(queryIndex + 1))
      )
    }
  }

  return null
}

export function storePromoCode(search: string): void {
  const code = parsePromoCode(search)
  if (!code) return
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ code, savedAt: Date.now() })
    )
  } catch {
    // Ignore storage errors
  }
}

export function readPromoCode(search = ''): string | null {
  const linked = parsePromoCode(search)
  if (linked) return linked
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (
      !saved ||
      typeof saved.savedAt !== 'number' ||
      Date.now() - saved.savedAt > MAX_AGE_MS
    ) {
      return null
    }
    return sanitizePromoCode(typeof saved.code === 'string' ? saved.code : null)
  } catch {
    return null
  }
}

export function clearPromoCode(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
