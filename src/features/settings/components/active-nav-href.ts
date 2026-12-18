/**
 * Selects the nav entry a pathname belongs to: an exact match, or else the
 * longest href it sits under — so `/settings/billing/plans` highlights Billing
 * (`/settings/billing`) without misclassifying `/settings/billing-info`.
 */
export function activeNavHref(
  pathname: string,
  hrefs: string[]
): string | undefined {
  const path = pathname.replace(/\/+$/, '') || '/'
  let best: string | undefined
  for (const href of hrefs) {
    if (path !== href && !path.startsWith(`${href}/`)) continue
    if (!best || href.length > best.length) best = href
  }
  return best
}
