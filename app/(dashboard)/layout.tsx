import { headers } from 'next/headers'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { AdminProvider } from '@/components/layout/AdminContext'
import { SidebarWithLogout } from '@/components/layout/LogoutButton'
import { TopBar } from '@/components/layout/TopBar'
import { RightPanel } from '@/components/layout/RightPanel'
import { GlobalPresenceRail } from '@/components/layout/GlobalPresenceRail'
import { ThemeApplier } from '@/components/layout/ThemeApplier'
import { DEFAULT_THEME_COLOR } from '@/lib/theme'
import { createServiceClient } from '@/lib/supabase/server'
import type { Admin, SiteConfig } from '@/types'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const reqHeaders = await headers()
  const [admin, siteConfigResult] = await Promise.all([
    requireCurrentAdmin(),
    createServiceClient().from('site_config').select('*').limit(1).single(),
  ])
  const siteConfig = siteConfigResult.data as SiteConfig | null

  // Determine page title from path
  const pathname = reqHeaders.get('x-pathname') ?? ''
  let title = siteConfig?.site_name ?? 'BLOCKBOARD'
  if (pathname === '/dashboard') title = 'Dashboard'
  else if (pathname.startsWith('/events/create')) title = 'Create Event'
  else if (/\/events\/[^/]+\/edit/.test(pathname)) title = 'Edit Event'
  else if (/\/events\/[^/]+\/scores/.test(pathname)) title = 'Score Entry'
  else if (/\/events\/[^/]+/.test(pathname)) title = 'Event Detail'
  else if (pathname.startsWith('/events')) title = 'Events'
  else if (pathname.startsWith('/scores')) title = 'Score Entry'
  else if (pathname.startsWith('/players')) title = 'Players'
  else if (pathname.startsWith('/admins')) title = 'Admin Management'
  else if (pathname.startsWith('/audit-log')) title = 'Audit Log'
  else if (pathname.startsWith('/settings')) title = 'Settings'
  else if (pathname.startsWith('/profile')) title = 'Profile'

  const userTheme = (admin as Admin).background_color ?? DEFAULT_THEME_COLOR

  return (
    <AdminProvider admin={admin as Admin}>
      <ThemeApplier color={userTheme} />
      <div className="bb-page">
        <div className="bb-shell">
          <SidebarWithLogout admin={admin as Admin} siteConfig={siteConfig} />
          <main className="bb-main">
            <TopBar title={title} admin={admin as Admin} />
            {children}
          </main>
          <RightPanel>
            <GlobalPresenceRail admin={admin as Admin} />
          </RightPanel>
        </div>
      </div>
    </AdminProvider>
  )
}
