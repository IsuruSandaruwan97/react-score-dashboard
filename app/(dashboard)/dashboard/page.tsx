import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/ui/icons'
import { Badge, ActionTag } from '@/components/ui/badge'
import { formatRelativeTime } from '@/lib/utils'
import type { AuditLog } from '@/types'
import { format } from 'date-fns'

export default async function DashboardPage() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) redirect('/login')

  const supabase = createServiceClient()

  const [
    { count: totalEvents },
    { count: activeEvents },
    { count: totalPlayers },
    { count: totalAdmins },
    { data: recentEvents },
    { data: recentActivity },
    { data: allEvents },
  ] = await Promise.all([
    supabase.from('events').select('*', { count: 'exact', head: true }),
    supabase.from('events').select('*', { count: 'exact', head: true }).eq('is_enabled', true),
    supabase.from('players').select('*', { count: 'exact', head: true }),
    supabase.from('user').select('*', { count: 'exact', head: true }),
    supabase
      .from('events')
      .select(`
        id, name, banner_color, is_enabled, created_at,
        rounds:rounds(count),
        players:players(count)
      `)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase.from('events').select('id, name').order('name'),
  ])

  const events = recentEvents ?? []
  const logs = (recentActivity ?? []) as AuditLog[]
  const eventOptions = allEvents ?? []

  return (
    <div className="col" style={{ gap: 18 }}>
      {/* Stat cards */}
      <div className="stat-grid">
        <div className="stat accent">
          <div className="lbl">Total Events</div>
          <div className="val">{totalEvents ?? 0}</div>
          <div className="ico"><Icon name="events" size={18} /></div>
        </div>
        <div className="stat">
          <div className="lbl">Active Events</div>
          <div className="val">{activeEvents ?? 0}</div>
          <div className="ico"><Icon name="flame" size={18} /></div>
        </div>
        <div className="stat">
          <div className="lbl">Total Players</div>
          <div className="val">{totalPlayers ?? 0}</div>
          <div className="ico"><Icon name="players" size={18} /></div>
        </div>
        <div className="stat">
          <div className="lbl">Total Admins</div>
          <div className="val">{totalAdmins ?? 0}</div>
          <div className="ico"><Icon name="admins" size={18} /></div>
        </div>
      </div>

      {/* Two column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: 18 }}>
        {/* Left column */}
        <div className="col" style={{ gap: 18 }}>
          {/* Recent Events */}
          <div className="bb-card flush">
            <div className="card-h" style={{ padding: '20px 22px 0' }}>
              <h3>Recent Events</h3>
              <Link href="/dashboard/events" className="link">
                View All <Icon name="arrowR" size={14} />
              </Link>
            </div>
            <div style={{ padding: '14px 22px 18px' }}>
              {events.length === 0 ? (
                <div className="center" style={{ padding: '32px 0', color: 'var(--text-3)' }}>
                  <p>No events yet.</p>
                </div>
              ) : (
                <table className="bb-table">
                  <thead>
                    <tr>
                      <th>Event Name</th>
                      <th style={{ width: 80 }}>Rounds</th>
                      <th style={{ width: 90 }}>Players</th>
                      <th style={{ width: 110 }}>Status</th>
                      <th style={{ width: 80 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((e: Record<string, unknown>) => (
                      <tr key={e.id as string}>
                        <td>
                          <div className="row" style={{ gap: 12 }}>
                            <span style={{
                              width: 28,
                              height: 28,
                              borderRadius: 7,
                              background: e.banner_color as string,
                              flexShrink: 0,
                              display: 'block',
                              boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.15)',
                            }} />
                            <div style={{ minWidth: 0, lineHeight: 1.3 }}>
                              <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {e.name as string}
                              </div>
                              <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                                {format(new Date(e.created_at as string), 'MMM d, yyyy')}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="muted">{(e.rounds as { count: number }[])?.[0]?.count ?? 0}</td>
                        <td className="muted">{(e.players as { count: number }[])?.[0]?.count ?? 0}</td>
                        <td>
                          <Badge variant={e.is_enabled ? 'active' : 'disabled'}>
                            {e.is_enabled ? 'Active' : 'Disabled'}
                          </Badge>
                        </td>
                        <td>
                          <Link href={`/dashboard/events/${e.id as string}`} className="btn sm ghost">
                            View →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bb-card">
            <div className="card-h">
              <h3>Recent Activity</h3>
              <Link href="/dashboard/audit-log" className="link">
                View Full Audit Log <Icon name="arrowR" size={14} />
              </Link>
            </div>
            {logs.length === 0 ? (
              <div className="center" style={{ padding: '20px 0', color: 'var(--text-3)', fontSize: 13 }}>
                No activity yet.
              </div>
            ) : (
              <div className="col" style={{ gap: 10 }}>
                {logs.map(log => (
                  <div key={log.id} className="row" style={{ gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <ActionTag action={log.action} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{log.details}</span>
                      <span style={{ marginLeft: 6, fontSize: 11, color: 'var(--text-3)' }}>
                        by {log.admin_name}
                      </span>
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-3)', flexShrink: 0 }}>
                      {formatRelativeTime(log.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column — Top Players */}
        <div className="bb-card">
          <div className="card-h">
            <h3>Top Players</h3>
          </div>
          {eventOptions.length === 0 ? (
            <div className="center" style={{ padding: '32px 0', color: 'var(--text-3)', fontSize: 13 }}>
              No events yet. Create an event to see top players.
            </div>
          ) : (
            <TopPlayersSection events={eventOptions as { id: string; name: string }[]} />
          )}
        </div>
      </div>
    </div>
  )
}

async function TopPlayersSection({ events }: { events: { id: string; name: string }[] }) {
  if (events.length === 0) return null

  const supabase = createServiceClient()
  const firstEvent = events[0]

  // Get first enabled round of the first event
  const { data: rounds } = await supabase
    .from('rounds')
    .select('id')
    .eq('event_id', firstEvent.id)
    .eq('is_enabled', true)
    .order('order_index')
    .limit(1)

  const roundId = rounds?.[0]?.id

  let leaderboard: Array<{ player_id: string; ign: string; total_score: number; rank: number }> = []
  if (roundId) {
    const { data } = await supabase.rpc('get_round_leaderboard', {
      p_round_id: roundId,
      p_limit: 5,
    })
    leaderboard = data ?? []
  }

  return (
    <div>
      <div style={{ marginBottom: 14, color: 'var(--text-3)', fontSize: 13 }}>
        {firstEvent.name}
      </div>
      {leaderboard.length === 0 ? (
        <div style={{ color: 'var(--text-3)', fontSize: 13, padding: '16px 0' }}>
          No scores yet.
        </div>
      ) : (
        <div className="col" style={{ gap: 8 }}>
          {leaderboard.map((p) => (
            <div key={p.player_id} className="row" style={{ gap: 12, padding: '8px 12px', background: 'var(--surface-soft)', borderRadius: 10 }}>
              <span style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: p.rank <= 3 ? 'var(--coral)' : 'var(--surface-2)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 11,
                fontWeight: 800,
                flexShrink: 0,
                color: p.rank <= 3 ? 'white' : 'var(--text-3)',
              }}>{p.rank}</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{p.ign}</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--coral)' }}>{p.total_score}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
