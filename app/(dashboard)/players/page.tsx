import { getDb } from '@/lib/db'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { PlayersClient } from '@/components/players/PlayersClient'

export default async function PlayersPage() {
  const admin = await requireCurrentAdmin()
  const db = getDb()

  // Fetch events for the top-level event selection cards.
  const { data: events } = await db
    .from('events')
    .select('id, name, description, banner_color, is_enabled, created_at, rounds:rounds!event_id(count), players:players(count)')
    .order('created_at', { ascending: false })

  return <PlayersClient admin={admin} events={events ?? []} />
}
