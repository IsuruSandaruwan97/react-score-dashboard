import { headers } from 'next/headers'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { AdminProvider } from '@/components/layout/AdminContext'
import { SidebarWithLogout } from '@/components/layout/LogoutButton'
import { TopBar } from '@/components/layout/TopBar'
import { RightPanel } from '@/components/layout/RightPanel'
import { GlobalPresenceRail } from '@/components/layout/GlobalPresenceRail'
import type { Admin } from '@/types'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const reqHeaders = await headers()
  const admin = await requireCurrentAdmin()

  // Determine page title from path
  const pathname = reqHeaders.get('x-pathname') ?? ''
  let title = 'BLOCKBOARD'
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

  return (
    <AdminProvider admin={admin as Admin}>
      <div className="bb-page">
        <div className="bb-shell">
          <SidebarWithLogout admin={admin as Admin} />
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
