import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { AuditLogClient } from '@/components/audit/AuditLogClient'

export default async function AuditLogPage() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) redirect('/login')

  const supabase = createServiceClient()
  const { data: admin } = await supabase
    .from('user')
    .select('id, role, name')
    .eq('id', session.user.id)
    .single()

  if (!admin) redirect('/login')

  return <AuditLogClient admin={admin} />
}
