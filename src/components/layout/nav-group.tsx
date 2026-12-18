import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { type ReactNode } from 'react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { Badge } from '../ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { isNavItemActive } from './nav-active'
import {
  type NavCollapsible,
  type NavGroup as NavGroupProps,
  type NavItem,
  type NavLink,
} from './types'

const ACTIVE_BAR_CLASS =
  'relative data-[active=true]:before:absolute data-[active=true]:before:inset-y-1.5 data-[active=true]:before:left-0 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-full data-[active=true]:before:bg-primary'

export function NavGroup({ title, items, dense }: NavGroupProps) {
  const { state, isMobile } = useSidebar()
  const { href, search } = useLocation({
    select: (location) => ({
      href: location.href,
      search: location.search as Record<string, unknown>,
    }),
  })

  return (
    <SidebarGroup className={cn(dense && 'py-1')}>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const key = `${item.title}-${item.url ?? 'group'}`

          if (!item.items) {
            return (
              <SidebarMenuLink
                key={key}
                item={item}
                href={href}
                search={search}
                siblings={items}
              />
            )
          }

          if (state === 'collapsed' && !isMobile) {
            return (
              <SidebarMenuCollapsedDropdown
                key={key}
                item={item}
                href={href}
                search={search}
                siblings={items}
              />
            )
          }

          return (
            <SidebarMenuCollapsible
              key={key}
              item={item}
              href={href}
              search={search}
              siblings={items}
            />
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function NavBadge({ children }: { children: ReactNode }) {
  return <Badge className='rounded-full px-1.5 py-0 text-xs'>{children}</Badge>
}

function SidebarMenuLink({
  item,
  href,
  search,
  siblings,
}: {
  item: NavLink
  href: string
  search: Record<string, unknown>
  siblings: readonly NavItem[]
}) {
  const { setOpenMobile } = useSidebar()
  const active = isNavItemActive(item, href, search, siblings)

  if (item.disabled) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          disabled
          tooltip={item.title}
          className='cursor-not-allowed opacity-50'
        >
          {item.icon && <item.icon />}
          <span className='truncate' title={item.title}>
            {item.title}
          </span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={item.title}
        className={ACTIVE_BAR_CLASS}
      >
        <Link
          to={item.url}
          search={item.search as never}
          activeOptions={{ exact: true }}
          aria-current={active ? 'page' : undefined}
          onClick={() => setOpenMobile(false)}
        >
          {item.icon && <item.icon />}
          <span className='truncate' title={item.title}>
            {item.title}
          </span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function SidebarMenuCollapsible({
  item,
  href,
  search,
  siblings,
}: {
  item: NavCollapsible
  href: string
  search: Record<string, unknown>
  siblings: readonly NavItem[]
}) {
  const { setOpenMobile } = useSidebar()
  const defaultOpen = isNavItemActive(item, href, search, siblings, true)

  return (
    <SidebarMenuItem>
      <Collapsible
        key={`${item.title}-${defaultOpen ? 'open' : 'closed'}`}
        defaultOpen={defaultOpen}
        className='group/collapsible'
      >
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title}>
            {item.icon && <item.icon />}
            <span className='truncate' title={item.title}>
              {item.title}
            </span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className='CollapsibleContent'>
          <SidebarMenuSub>
            {item.items.map((subItem) => {
              const subActive = isNavItemActive(
                subItem,
                href,
                search,
                item.items
              )
              return (
                <SidebarMenuSubItem key={subItem.title}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={subActive}
                    className={ACTIVE_BAR_CLASS}
                  >
                    <Link
                      to={subItem.url}
                      search={subItem.search as never}
                      activeOptions={{ exact: true }}
                      aria-current={subActive ? 'page' : undefined}
                      onClick={() => setOpenMobile(false)}
                    >
                      {subItem.icon && <subItem.icon />}
                      <span className='truncate' title={subItem.title}>
                        {subItem.title}
                      </span>
                      {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              )
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    </SidebarMenuItem>
  )
}

function SidebarMenuCollapsedDropdown({
  item,
  href,
  search,
  siblings,
}: {
  item: NavCollapsible
  href: string
  search: Record<string, unknown>
  siblings: readonly NavItem[]
}) {
  const active = isNavItemActive(item, href, search, siblings)

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={active}
            className={ACTIVE_BAR_CLASS}
          >
            {item.icon && <item.icon />}
            <span className='truncate' title={item.title}>
              {item.title}
            </span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={4}>
          <DropdownMenuLabel>
            {item.title} {item.badge ? `(${item.badge})` : ''}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.items.map((sub) => {
            const subActive = isNavItemActive(sub, href, search, item.items)
            return (
              <DropdownMenuItem key={`${sub.title}-${sub.url}`} asChild>
                <Link
                  to={sub.url}
                  search={sub.search as never}
                  aria-current={subActive ? 'page' : undefined}
                  className={cn(subActive && 'bg-secondary')}
                >
                  {sub.icon && <sub.icon />}
                  <span className='max-w-52 text-wrap'>{sub.title}</span>
                  {sub.badge && (
                    <span className='ms-auto text-xs'>{sub.badge}</span>
                  )}
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}
