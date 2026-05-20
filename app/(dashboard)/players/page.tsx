import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { PlayersClient } from '@/components/players/PlayersClient'

export default async function PlayersPage() {
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  // Fetch events for filter dropdown
  const { data: events } = await supabase
    .from('events')
    .select('id, name, banner_color')
    .order('name')

  return <PlayersClient admin={admin} events={events ?? []} />
}
