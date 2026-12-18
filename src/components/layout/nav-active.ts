/**
 * Pure active-route matching for sidebar navigation items.
 * Supports exact paths, prefix matching, multi-path sections, exclusions,
 * and search-param disambiguation when multiple items share a base path.
 */

export type ActiveCandidate = {
  url?: string
  /** Search params that must all equal the current ones for the item to be active. */
  search?: Record<string, string>
  /** Active only on its exact URL, never on child routes. */
  exact?: boolean
  /** Active on any URL under its path, regardless of query params. */
  matchPrefix?: boolean
  /** Active at or under any of these paths. */
  matchPaths?: readonly string[]
  /** Never active at or under these paths, even when another rule matches. */
  exclude?: readonly string[]
  items?: { url?: string }[]
}

type CurrentSearch = Record<string, unknown>

/** `path` is `prefix` itself or a child route under it (`/settings/x`, not `/settingsx`). */
function isAtOrUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`)
}

function matchesPath(
  href: string,
  item: ActiveCandidate,
  mainNav: boolean
): boolean {
  const path = href.split('?')[0] ?? href
  if (item.exclude?.some((prefix) => isAtOrUnder(path, prefix))) return false
  if (item.matchPaths) {
    return item.matchPaths.some((prefix) => isAtOrUnder(path, prefix))
  }
  if (item.matchPrefix && item.url) {
    const baseUrl = item.url.split('?')[0] ?? item.url
    return isAtOrUnder(path, baseUrl)
  }
  if (item.exact) {
    return path === item.url || href === item.url
  }
  return (
    href === item.url ||
    path === item.url ||
    !!item.items?.some((child) => child.url === href || child.url === path) ||
    (mainNav &&
      href.split('/')[1] !== '' &&
      href.split('/')[1] === item.url?.split('/')[1])
  )
}

function matchesSearch(
  want: Record<string, string>,
  current: CurrentSearch
): boolean {
  return Object.entries(want).every(
    ([key, value]) =>
      current[key] !== undefined &&
      current[key] !== null &&
      String(current[key]) === value
  )
}

/**
 * Determine whether `item` is active for the current `(href, search)`.
 * An item with no `search` yields to a sibling whose path AND `search` both match.
 */
export function isNavItemActive(
  item: ActiveCandidate,
  href: string,
  search: CurrentSearch = {},
  siblings: readonly ActiveCandidate[] = [],
  mainNav = false
): boolean {
  if (!matchesPath(href, item, mainNav)) return false
  if (item.search) return matchesSearch(item.search, search)
  return !siblings.some(
    (other) =>
      other !== item &&
      !!other.search &&
      matchesPath(href, other, false) &&
      matchesSearch(other.search, search)
  )
}
