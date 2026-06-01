import { requireCurrentAdmin } from '@/lib/auth/server'
import { createServiceClient } from '@/lib/supabase/server'
import { EventsClient } from '@/components/events/EventsClient'

const PAGE_SIZE = 8

interface EventRow {
  id: string
  name: string
  description: string | null
  banner_color: string
  is_enabled: boolean
  created_at: string
  rounds: { count: number }[]
  players: { count: number }[]
}

export default async function EventsPage() {
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()
  const isSuperAdmin = admin.role === 'super_admin'

  // For non-super-admins, pre-fetch enabled event IDs to filter round/player counts
  const enabledEventIds = isSuperAdmin
    ? null
    : ((await supabase.from('events').select('id').eq('is_enabled', true)).data?.map(e => e.id) ?? [])

  let eventsQuery = supabase
    .from('events')
    .select('id, name, description, banner_color, is_enabled, created_at, rounds:rounds!event_id(count), players:players(count)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(0, PAGE_SIZE - 1)
  if (!isSuperAdmin) eventsQuery = eventsQuery.eq('is_enabled', true)

  let statsTotalQuery = supabase.from('events').select('*', { count: 'exact', head: true })
  const statsActiveQuery = supabase.from('events').select('*', { count: 'exact', head: true }).eq('is_enabled', true)
  let roundsQuery = supabase.from('rounds').select('*', { count: 'exact', head: true })
  let playersQuery = supabase.from('players').select('*', { count: 'exact', head: true })

  if (!isSuperAdmin) {
    statsTotalQuery = statsTotalQuery.eq('is_enabled', true)
    const ids = enabledEventIds ?? []
    if (ids.length > 0) {
      roundsQuery = roundsQuery.in('event_id', ids)
      playersQuery = playersQuery.in('event_id', ids)
    } else {
      roundsQuery = roundsQuery.eq('event_id', '00000000-0000-0000-0000-000000000000')
      playersQuery = playersQuery.eq('event_id', '00000000-0000-0000-0000-000000000000')
    }
  }

  const [
    { data: events, count: total },
    { count: statsTotal },
    { count: statsActive },
    { count: totalRounds },
    { count: totalPlayers },
  ] = await Promise.all([eventsQuery, statsTotalQuery, statsActiveQuery, roundsQuery, playersQuery])

  const initialStats = {
    total: statsTotal ?? 0,
    active: statsActive ?? 0,
    disabled: (statsTotal ?? 0) - (statsActive ?? 0),
    totalRounds: totalRounds ?? 0,
    totalPlayers: totalPlayers ?? 0,
  }

  return (
    <EventsClient
      admin={admin}
      initialEvents={(events ?? []) as EventRow[]}
      initialTotal={total ?? 0}
      initialStats={initialStats}
    />
  )
}
