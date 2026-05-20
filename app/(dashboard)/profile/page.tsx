import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { ProfileClient } from '@/components/profile/ProfileClient'

export default async function ProfilePage() {
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  const { data: loginHistory } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('action', 'LOGIN')
    .order('created_at', { ascending: false })
    .limit(10)

  // Filter to this admin's logs
  const myHistory = (loginHistory ?? []).filter(
    l => l.admin_id === admin.id || l.admin_name === admin.name
  )

  return <ProfileClient admin={admin as never} loginHistory={myHistory as never} />
}
