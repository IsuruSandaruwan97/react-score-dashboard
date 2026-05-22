import { requireSuperAdmin } from '@/lib/auth/server'
import { createServiceClient } from '@/lib/supabase/server'
import { AdminsClient } from '@/components/admins/AdminsClient'
import type { AdminInvite } from '@/types'

const PAGE_SIZE = 20

interface AdminRow {
  id: string
  name: string
  email: string
  role: string
  is_active: boolean
  last_active_at: string | null
  createdAt: string
}

export default async function AdminsPage() {
  const admin = await requireSuperAdmin()
  const supabase = createServiceClient()

  const [
    { data: admins, count: total },
    { count: activeCount },
    { count: disabledCount },
    { data: recentlyActive },
    { data: pendingInvites },
  ] = await Promise.all([
    supabase.from('user').select('*', { count: 'exact' }).order('createdAt', { ascending: false }).range(0, PAGE_SIZE - 1),
    supabase.from('user').select('*', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('user').select('*', { count: 'exact', head: true }).eq('is_active', false),
    supabase.from('user').select('*').order('last_active_at', { ascending: false }).limit(5),
    supabase.from('admin_invites').select('*').is('accepted_at', null).order('created_at', { ascending: false }),
  ])

  return (
    <AdminsClient
      currentAdmin={admin}
      initialAdmins={(admins ?? []) as AdminRow[]}
      initialTotal={total ?? 0}
      initialActiveCount={activeCount ?? 0}
      initialDisabledCount={disabledCount ?? 0}
      initialRecentlyActive={(recentlyActive ?? []) as AdminRow[]}
      initialPendingInvites={(pendingInvites ?? []) as AdminInvite[]}
    />
  )
}
