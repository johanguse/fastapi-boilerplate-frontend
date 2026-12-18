const STORAGE_KEY = 'app:plan-selection'
const MAX_AGE_MS = 60 * 60 * 1000 // 1 hour

export const PLAN_IDS = ['free', 'starter', 'pro', 'business'] as const
export type PlanId = (typeof PLAN_IDS)[number]

export interface PlanSelection {
  plan: PlanId
  billing: 'monthly' | 'yearly'
}

const isPlanId = (value: string | null): value is PlanId =>
  (PLAN_IDS as readonly (string | null)[]).includes(value)

export function parsePlanSelection(search: string): PlanSelection | null {
  const params = new URLSearchParams(search)
  const plan = params.get('plan')
  if (!isPlanId(plan)) return null
  const rawBilling = params.get('billing') ?? 'monthly'
  const billing =
    rawBilling === 'annual' || rawBilling === 'yearly'
      ? 'yearly'
      : rawBilling === 'monthly'
        ? 'monthly'
        : null
  if (!billing) return null
  return { plan, billing }
}

/** Persist plan selection before auth/onboarding redirects so sign-up & OAuth keep it. */
export function storePlanSelection(search: string): void {
  const selection = parsePlanSelection(search)
  if (!selection) return
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...selection, savedAt: Date.now() })
    )
  } catch {
    // Storage may be unavailable; never block auth or billing.
  }
}

export function readPlanSelection(search = ''): PlanSelection | null {
  const linked = parsePlanSelection(search)
  if (linked) return linked
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null')
    if (
      !saved ||
      typeof saved.savedAt !== 'number' ||
      Date.now() - saved.savedAt > MAX_AGE_MS
    ) {
      return null
    }
    return parsePlanSelection(
      new URLSearchParams({
        plan: String(saved.plan ?? ''),
        billing: String(saved.billing ?? ''),
      }).toString()
    )
  } catch {
    return null
  }
}

export function clearPlanSelection(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
