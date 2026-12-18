import { type LinkProps } from '@tanstack/react-router'

type User = {
  name: string
  email: string
  avatar: string
}

type Team = {
  name: string
  logo: React.ElementType
  plan: string
}

type BaseNavItem = {
  title: string
  badge?: string
  icon?: React.ElementType
  disabled?: boolean
  search?: Record<string, string>
  exact?: boolean
  matchPrefix?: boolean
  matchPaths?: readonly string[]
  exclude?: readonly string[]
}

type NavLink = BaseNavItem & {
  url: LinkProps['to'] | (string & {})
  items?: never
}

type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: LinkProps['to'] | (string & {}) })[]
  url?: never
}

type NavItem = NavCollapsible | NavLink

type NavGroup = {
  title: string
  items: NavItem[]
  dense?: boolean
}

type SecondaryNavItem = {
  title: string
  url: string
  icon: React.ElementType
}

type SidebarData = {
  user: User
  teams: Team[]
  navGroups: NavGroup[]
  secondaryNav?: SecondaryNavItem[]
}

export type {
  NavCollapsible,
  NavGroup,
  NavItem,
  NavLink,
  SecondaryNavItem,
  SidebarData,
}
