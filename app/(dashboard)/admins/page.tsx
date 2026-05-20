import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { AdminsClient } from '@/components/admins/AdminsClient'

export default async function AdminsPage() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) redirect('/login')

  const supabase = createServiceClient()
  const { data: admin } = await supabase
    .from('user')
    .select('id, role, name')
    .eq('id', session.user.id)
    .single()

  if (!admin || admin.role !== 'super_admin') redirect('/dashboard')

  return <AdminsClient currentAdmin={admin} />
}
