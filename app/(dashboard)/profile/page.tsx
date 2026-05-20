import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { ProfileClient } from '@/components/profile/ProfileClient'

export default async function ProfilePage() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) redirect('/login')

  const supabase = createServiceClient()

  const [{ data: admin }, { data: loginHistory }] = await Promise.all([
    supabase
      .from('user')
      .select('*')
      .eq('id', session.user.id)
      .single(),
    supabase
      .from('audit_logs')
      .select('*')
      .eq('action', 'LOGIN')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  if (!admin) redirect('/login')

  // Filter to this admin's logs
  const myHistory = (loginHistory ?? []).filter(
    l => l.admin_id === admin.id || l.admin_name === admin.name
  )

  return <ProfileClient admin={admin as never} loginHistory={myHistory as never} />
}
