import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { PlayersClient } from '@/components/players/PlayersClient'

export default async function PlayersPage() {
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

  // Fetch events for filter dropdown
  const { data: events } = await supabase
    .from('events')
    .select('id, name, banner_color')
    .order('name')

  return <PlayersClient admin={admin} events={events ?? []} />
}
