import { createServiceClient } from '@/lib/supabase/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { EventsClient } from '@/components/events/EventsClient'

export default async function EventsPage() {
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

  return <EventsClient admin={admin} />
}
