import { Outlet, useLocation } from '@tanstack/react-router'
import { EmailVerificationBanner } from '@/components/email-verification-banner'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { NavSecondary } from '@/components/nav-secondary'
import { SkipToMain } from '@/components/skip-to-main'
import {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth-store'
import { useSidebarData } from './hooks/use-sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'
import { SidebarPlanCard } from './sidebar-plan-card'
import { TeamSwitcher } from './team-switcher'

type AuthenticatedLayoutProps = {
  readonly children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  const sidebarData = useSidebarData()
  const { user } = useAuth()
  const pathname = useLocation({ select: (location) => location.pathname })
  const isOnboardingRoute = pathname.startsWith('/onboarding')

  if (isOnboardingRoute) {
    return (
      <SearchProvider>
        <LayoutProvider>
          <SkipToMain />
          <div className='min-h-svh bg-background'>
            {children ?? <Outlet />}
          </div>
        </LayoutProvider>
      </SearchProvider>
    )
  }

  const isEmailUnverified = !!user && !user.is_verified && !user.emailVerified

  return (
    <SearchProvider>
      <SidebarProvider defaultOpen={defaultOpen}>
        <LayoutProvider>
          <SkipToMain />
          <AppSidebar>
            <SidebarHeader>
              <TeamSwitcher />
            </SidebarHeader>
            <SidebarContent>
              {sidebarData.navGroups.map((props) => (
                <NavGroup key={props.title} {...props} />
              ))}
              {sidebarData.secondaryNav && (
                <NavSecondary
                  items={sidebarData.secondaryNav}
                  className='mt-auto'
                />
              )}
            </SidebarContent>
            <SidebarFooter>
              <SidebarPlanCard />
              <NavUser />
            </SidebarFooter>
            <SidebarRail />
          </AppSidebar>
          <SidebarInset
            className={cn(
              'has-[[data-layout=fixed]]:h-svh',
              'peer-data-[variant=inset]:has-[[data-layout=fixed]]:h-[calc(100svh-(var(--spacing)*4))]',
              '@container/content'
            )}
          >
            <div className='sticky top-0 z-20 flex h-12 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden'>
              <SidebarTrigger className='-ml-1' />
            </div>
            {isEmailUnverified && (
              <div className='px-4 pt-4'>
                <EmailVerificationBanner email={user.email} />
              </div>
            )}
            {children ?? <Outlet />}
          </SidebarInset>
        </LayoutProvider>
      </SidebarProvider>
    </SearchProvider>
  )
}
