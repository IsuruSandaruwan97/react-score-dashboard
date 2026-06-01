import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { PlayersClient } from '@/components/players/PlayersClient'

export default async function PlayersPage() {
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  // Fetch events for the top-level event selection cards.
  const { data: events } = await supabase
    .from('events')
    .select('id, name, description, banner_color, is_enabled, created_at, rounds:rounds!event_id(count), players:players(count)')
    .order('created_at', { ascending: false })

  return <PlayersClient admin={admin} events={events ?? []} />
}
