import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { AdminProvider } from '@/components/layout/AdminContext'
import { SidebarWithLogout } from '@/components/layout/LogoutButton'
import { TopBar } from '@/components/layout/TopBar'
import { RightPanel } from '@/components/layout/RightPanel'
import { GlobalPresenceRail } from '@/components/layout/GlobalPresenceRail'
import type { Admin } from '@/types'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const reqHeaders = await headers()

  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) redirect('/login')

  const supabase = createServiceClient()
  const { data: admin } = await supabase
    .from('user')
    .select('*')
    .eq('id', session.user.id)
    .single()

  if (!admin || !admin.is_active) redirect('/login')

  // Determine page title from path
  const pathname = reqHeaders.get('x-pathname') ?? ''
  let title = 'BLOCKBOARD'
  if (pathname === '/dashboard') title = 'Dashboard'
  else if (pathname.startsWith('/dashboard/events/create')) title = 'Create Event'
  else if (/\/dashboard\/events\/[^/]+\/edit/.test(pathname)) title = 'Edit Event'
  else if (/\/dashboard\/events\/[^/]+\/scores/.test(pathname)) title = 'Score Entry'
  else if (/\/dashboard\/events\/[^/]+/.test(pathname)) title = 'Event Detail'
  else if (pathname.startsWith('/dashboard/events')) title = 'Events'
  else if (pathname.startsWith('/dashboard/players')) title = 'Players'
  else if (pathname.startsWith('/dashboard/admins')) title = 'Admin Management'
  else if (pathname.startsWith('/dashboard/audit-log')) title = 'Audit Log'
  else if (pathname.startsWith('/dashboard/settings')) title = 'Settings'
  else if (pathname.startsWith('/dashboard/profile')) title = 'Profile'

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
