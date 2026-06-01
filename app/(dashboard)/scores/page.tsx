import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { Icon } from '@/components/ui/icons'
import { Badge } from '@/components/ui/badge'

export default async function ScoresPage() {
  await requireCurrentAdmin()
  const supabase = createServiceClient()

  const { data: events } = await supabase
    .from('events')
    .select(`
      id, name, banner_color, is_enabled,
      rounds:rounds!event_id(id, name, is_enabled, order_index, scoring_criteria:scoring_criteria(count)),
      players:players(count)
    `)
    .order('created_at', { ascending: false })

  const allEvents = (events ?? []) as Array<{
    id: string
    name: string
    banner_color: string
    is_enabled: boolean
    rounds: Array<{ id: string; name: string; is_enabled: boolean; order_index: number; scoring_criteria: { count: number }[] }>
    players: { count: number }[]
  }>

  const activeEvents = allEvents.filter(e => e.is_enabled)
  const inactiveEvents = allEvents.filter(e => !e.is_enabled)

  return (
    <div className="col" style={{ gap: 24 }}>
      {allEvents.length === 0 ? (
        <div className="bb-card center" style={{ padding: '80px 0', flexDirection: 'column', gap: 14 }}>
          <Icon name="scores" size={44} style={{ color: 'var(--text-3)' }} />
          <div style={{ fontSize: 18, fontWeight: 700 }}>No events yet</div>
          <div style={{ color: 'var(--text-3)', fontSize: 14 }}>Create an event first to start entering scores.</div>
          <Link href="/events/create" className="btn primary" style={{ marginTop: 4 }}>
            <Icon name="plus" size={15} /> Create Event
          </Link>
        </div>
      ) : (
        <>
          {activeEvents.length > 0 && (
            <div className="col" style={{ gap: 14 }}>
              <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Active Events
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
                {activeEvents.map(event => (
                  <EventScoreCard key={event.id} event={event} />
                ))}
              </div>
            </div>
          )}

          {inactiveEvents.length > 0 && (
            <div className="col" style={{ gap: 14 }}>
              <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Inactive Events
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
                {inactiveEvents.map(event => (
                  <EventScoreCard key={event.id} event={event} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function EventScoreCard({ event }: {
  event: {
    id: string
    name: string
    banner_color: string
    is_enabled: boolean
    rounds: Array<{ id: string; name: string; is_enabled: boolean; order_index: number; scoring_criteria: { count: number }[] }>
    players: { count: number }[]
  }
}) {
  const sortedRounds = [...event.rounds].sort((a, b) => a.order_index - b.order_index)
  const activeRounds = sortedRounds.filter(r => r.is_enabled)
  const playerCount = event.players?.[0]?.count ?? 0

  return (
    <div className="bb-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Color bar */}
      <div style={{ height: 5, borderRadius: 4, background: event.banner_color, margin: '-4px -4px 0' }} />

      {/* Header */}
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3, marginBottom: 4 }}>{event.name}</div>
          <div className="row" style={{ gap: 12, fontSize: 12, color: 'var(--text-3)' }}>
            <span><b style={{ color: 'var(--text-2)' }}>{playerCount}</b> players</span>
            <span><b style={{ color: 'var(--text-2)' }}>{sortedRounds.length}</b> rounds</span>
          </div>
        </div>
        <Badge variant={event.is_enabled ? 'active' : 'disabled'}>
          {event.is_enabled ? 'Active' : 'Disabled'}
        </Badge>
      </div>

      {/* Rounds list */}
      {sortedRounds.length === 0 ? (
        <div style={{ fontSize: 13, color: 'var(--text-3)', padding: '8px 0' }}>No rounds configured.</div>
      ) : (
        <div className="col" style={{ gap: 6 }}>
          {sortedRounds.map((round, i) => (
            <div key={round.id} className="row" style={{ gap: 10, padding: '8px 10px', background: 'var(--surface-soft)', borderRadius: 9, alignItems: 'center' }}>
              <span style={{
                width: 22, height: 22, borderRadius: 6,
                background: round.is_enabled ? event.banner_color : 'var(--surface-2)',
                color: round.is_enabled ? 'white' : 'var(--text-3)',
                display: 'grid', placeItems: 'center',
                fontSize: 10, fontWeight: 800, flexShrink: 0,
              }}>{i + 1}</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{round.name}</span>
              <span style={{ fontSize: 11, color: 'var(--text-3)' }}>
                {round.scoring_criteria?.[0]?.count ?? 0} criteria
              </span>
              <Badge variant={round.is_enabled ? 'active' : 'disabled'} style={{ fontSize: 10 }}>
                {round.is_enabled ? 'Open' : 'Locked'}
              </Badge>
            </div>
          ))}
        </div>
      )}

      {/* Action */}
      <Link
        href={`/events/${event.id}/scores`}
        className={`btn ${activeRounds.length > 0 ? 'primary' : 'ghost'} sm`}
        style={{ textAlign: 'center', marginTop: 'auto' }}
      >
        <Icon name="scores" size={13} />
        {activeRounds.length > 0 ? 'Enter Scores' : 'View Scores'}
      </Link>
    </div>
  )
}
