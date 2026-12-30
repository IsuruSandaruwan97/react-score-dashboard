import Link from 'next/link'
import { format } from 'date-fns'
import { OnlineAdminsList, OnlineAdminsStat } from '@/components/dashboard/OnlineAdminsStat'
import { Icon } from '@/components/ui/icons'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { getDb } from '@/lib/db'

const AVATAR_COLORS = ['coral', 'voxel', 'gold', 'sky', 'plum']

type DashboardEvent = {
  id: string
  name: string
  description: string | null
  banner_color: string | null
  is_enabled: boolean
  created_at: string
  rounds?: unknown
  players?: unknown
}

function relationCount(value: unknown): number {
  if (!Array.isArray(value)) return 0

  const first = value[0] as { count?: unknown } | undefined
  return typeof first?.count === 'number' ? first.count : 0
}

export default async function DashboardPage() {
  await requireCurrentAdmin()
  const db = getDb()

  type FeaturedRaw = DashboardEvent & {
    field_defs: { field_name: string; is_primary: boolean }[]
    top_players: { id: string; field_values: Record<string, string>; scores: { score: number | null }[] | null }[]
  }

  const [
    { count: totalEvents },
    { count: activeEvents },
    { count: totalPlayers },
    { data: eventsRaw },
    { data: featuredRaw },
  ] = await Promise.all([
    db.from('events').select('*', { count: 'exact', head: true }),
    db.from('events').select('*', { count: 'exact', head: true }).eq('is_enabled', true),
    db.from('players').select('*', { count: 'exact', head: true }),
    db
      .from('events')
      .select('id, name, banner_color, is_enabled, created_at, description, rounds:rounds!event_id(count), players:players(count)')
      .order('created_at', { ascending: false })
      .limit(6),
    // Embed top_players in the featured event query to eliminate the sequential waterfall
    db
      .from('events')
      .select('id, name, banner_color, is_enabled, created_at, description, rounds:rounds!event_id(count), players:players(count), field_defs:player_field_definitions(field_name, is_primary), top_players:players(id, field_values, scores(score))')
      .eq('is_enabled', true)
      .order('created_at', { ascending: false })
      .limit(1),
  ])

  const events = (eventsRaw ?? []) as DashboardEvent[]
  const featuredEvent = ((featuredRaw ?? []) as FeaturedRaw[])[0] as FeaturedRaw | undefined
  const quickEvents = events.filter((event) => event.id !== featuredEvent?.id).slice(0, 3)
  const recentEvents = events.slice(0, 4)

  const primaryField = featuredEvent?.field_defs.find((field) => field.is_primary)?.field_name ?? ''
  const topPlayers = ((featuredEvent?.top_players ?? []) as FeaturedRaw['top_players'])
    .map((player) => ({
      id: player.id,
      ign: player.field_values?.[primaryField] || 'Unknown',
      total: (player.scores ?? []).reduce((sum, score) => sum + (score.score ?? 0), 0),
      rank: 0,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6)
    .map((player, index) => ({ ...player, rank: index + 1 }))

  return (
    <div className="col" style={{ gap: 18 }}>
      <div className="stat-grid">
        <div className="stat accent">
          <div className="lbl">Total Events</div>
          <div className="val">{totalEvents ?? 0}</div>
          <div className="sub">All time</div>
          <div className="ico">
            <Icon name="events" size={18} />
          </div>
        </div>
        <div className="stat">
          <div className="lbl">Active Events</div>
          <div className="val">{activeEvents ?? 0}</div>
          <div className="sub">Currently enabled</div>
          <div className="ico">
            <Icon name="flame" size={18} />
          </div>
        </div>
        <div className="stat">
          <div className="lbl">Total Participants</div>
          <div className="val">{totalPlayers ?? 0}</div>
          <div className="sub">Across all events</div>
          <div className="ico">
            <Icon name="players" size={18} />
          </div>
        </div>
        <div className="stat">
          <div className="lbl">Online Admins</div>
          <OnlineAdminsStat fallbackCount={1} />
          <div className="ico">
            <Icon name="admins" size={18} />
          </div>
        </div>
      </div>

      <div className="dashboard-content-grid">
        <div className="col" style={{ gap: 18 }}>
          {featuredEvent && (
            <div className="featured-card">
              <div className="featured-bg" />
              <div className="featured-art">
                <div className="fa-cube fa-c1" />
                <div className="fa-cube fa-c2" />
                <div className="fa-cube fa-c3" />
                <div className="fa-cube fa-c4" />
                <div className="fa-cube fa-c5" />
                <div className="fa-trophy">
                  <Icon name="trophy" size={140} stroke={1.2} />
                </div>
              </div>
              <div className="featured-content">
                <div className="row" style={{ gap: 8 }}>
                  <span className="badge live" style={{ background: 'white', color: 'var(--coral)' }}>
                    <Icon name="flame" size={12} /> Featured
                  </span>
                  <span className="featured-chip">
                    <Icon name="trophy" size={12} />
                    Multi-Round
                  </span>
                  <span className="featured-chip">
                    <span style={{ width: 14, height: 14, borderRadius: 4, background: '#1a1a2e', display: 'grid', placeItems: 'center', color: 'var(--voxel)', fontSize: 9, fontWeight: 900 }}>{'</>'}</span>
                    Live Scoring
                  </span>
                </div>
                <h2>{featuredEvent.name}</h2>
                <p>{featuredEvent.description || 'Multi-round scoring event with live leaderboards and real-time updates.'}</p>
                <div className="row featured-cta-row" style={{ gap: 12, alignItems: 'center' }}>
                  <div className="featured-reviewers">
                    {topPlayers.slice(0, 3).map((player, index) => (
                      <div key={player.id} className={`avatar ${AVATAR_COLORS[index]}`}>{player.ign.slice(0, 2).toUpperCase()}</div>
                    ))}
                  </div>
                  <button className="btn featured-meta-btn" style={{ background: 'white', color: 'var(--coral)', borderColor: 'transparent', whiteSpace: 'nowrap' }}>
                    <Icon name="star" size={14} /> {relationCount(featuredEvent.players)} Participants - {relationCount(featuredEvent.rounds)} Rounds
                  </button>
                  <div className="spacer" />
                  <Link href={`/events/${featuredEvent.id}`} className="btn primary" style={{ background: 'white', color: 'var(--coral)', whiteSpace: 'nowrap' }}>
                    Open Event <Icon name="arrowR" size={14} />
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="bb-card flush">
            <div className="card-h" style={{ padding: '20px 22px 0' }}>
              <h3>Recent Events</h3>
              <Link href="/events" className="link">
                View All <Icon name="arrowR" size={14} />
              </Link>
            </div>
            <div style={{ padding: '14px 22px 18px' }}>
              {recentEvents.length === 0 ? (
                <div className="center" style={{ padding: '32px 0', color: 'var(--text-3)' }}>No events yet.</div>
              ) : (
                <table className="bb-table">
                  <thead>
                    <tr>
                      <th>Event Name</th>
                      <th style={{ width: 80 }}>Rounds</th>
                      <th style={{ width: 90 }}>Participants</th>
                      <th style={{ width: 110 }}>Status</th>
                      <th style={{ width: 80 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {recentEvents.map((event) => (
                      <tr key={event.id}>
                        <td>
                          <div className="row" style={{ gap: 12 }}>
                            <span style={{ width: 28, height: 28, borderRadius: 7, background: event.banner_color || 'var(--coral)', flexShrink: 0, display: 'block', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.15)' }} />
                            <div style={{ minWidth: 0, lineHeight: 1.3 }}>
                              <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{event.name}</div>
                              <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>{format(new Date(event.created_at), 'MMM d, yyyy')}</div>
                            </div>
                          </div>
                        </td>
                        <td className="muted">{relationCount(event.rounds)}</td>
                        <td className="muted">{relationCount(event.players)}</td>
                        <td>
                          <span className={`badge ${event.is_enabled ? 'active' : 'disabled'}`}>
                            {event.is_enabled && <span className="pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />}
                            {event.is_enabled ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td>
                          <Link href={`/events/${event.id}`} className="btn xs">View</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 18 }}>
          {featuredEvent && (
            <div className="col" style={{ gap: 10 }}>
              {quickEvents.map((event) => (
                <Link key={event.id} href={`/events/${event.id}`} className="quick-tile">
                  <div className="quick-tile-icon" style={{ background: event.banner_color || 'var(--coral)' }}>
                    <Icon name="cube" size={22} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{event.name}</div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      {relationCount(event.rounds)} rounds - {relationCount(event.players)} participants - {event.is_enabled ? 'Active' : 'Disabled'}
                    </div>
                  </div>
                  <Icon name="chevR" size={18} />
                </Link>
              ))}
              {quickEvents.length === 0 && (
                <div className="bb-card center" style={{ minHeight: 82, color: 'var(--text-3)', fontSize: 13 }}>
                  No other events yet.
                </div>
              )}
            </div>
          )}

          <div className="bb-card">
            <div className="card-h">
              <h3>Top Participants</h3>
            </div>
            {topPlayers.length === 0 ? (
              <div className="center" style={{ padding: '32px 0', color: 'var(--text-3)', fontSize: 13 }}>No scores yet. Enter scores to see rankings.</div>
            ) : (
              <div className="col" style={{ gap: 8 }}>
                {topPlayers.map((player, index) => (
                  <div key={player.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0' }}>
                    <div style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 12,
                      fontWeight: 800,
                      flexShrink: 0,
                      background: index === 0 ? 'linear-gradient(135deg, #f5b945, #c98a1c)' : index === 1 ? 'linear-gradient(135deg, #c8c8c8, #999)' : index === 2 ? 'linear-gradient(135deg, #cd7f32, #8b5a1e)' : 'var(--surface-2)',
                      color: index < 2 ? '#2d1518' : index === 2 ? 'white' : 'var(--text-3)',
                    }}
                    >
                      {player.rank}
                    </div>
                    <div className={`avatar ${AVATAR_COLORS[index % AVATAR_COLORS.length]}`} style={{ width: 32, height: 32 }}>
                      {player.ign.slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{player.ign}</div>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>{player.total}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bb-card">
            <div className="card-h">
              <h3>Online Admins</h3>
              <span className="badge live"><span className="pulse" />Live presence</span>
            </div>
            <OnlineAdminsList />
          </div>
        </div>
      </div>

      <style>{`
        .dashboard-content-grid {
          display: grid;
          grid-template-columns: 1.55fr 1fr;
          gap: 18px;
          align-items: start;
        }
        .featured-card {
          position: relative;
          background: linear-gradient(135deg, var(--coral) 0%, var(--coral-2) 100%);
          border-radius: var(--r-lg);
          overflow: hidden;
          color: white;
          min-height: 320px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }
        .featured-bg {
          position: absolute; inset: 0;
          background:
            radial-gradient(circle at 85% 25%, rgba(255,200,80,0.45) 0%, transparent 35%),
            radial-gradient(circle at 15% 90%, rgba(107,206,77,0.3) 0%, transparent 45%);
          pointer-events: none;
        }
        .featured-art {
          position: absolute; top: 0; right: 0; bottom: 0; width: 50%;
          pointer-events: none; overflow: hidden;
        }
        .fa-cube {
          position: absolute;
          border-radius: 14px;
          box-shadow: 0 14px 28px -10px rgba(0,0,0,0.4), inset 0 -10px 0 rgba(0,0,0,0.1);
        }
        .fa-c1 { width: 80px; height: 80px; top: 18%; right: 38%; transform: rotate(-12deg); background: linear-gradient(135deg, #2d1518, #41201f); }
        .fa-c2 { width: 60px; height: 60px; top: 50%; right: 60%; transform: rotate(8deg); background: linear-gradient(135deg, #6bce4d, #3f9c2c); }
        .fa-c3 { width: 50px; height: 50px; top: 25%; right: 12%; transform: rotate(20deg); background: linear-gradient(135deg, #f5b945, #c98a1c); }
        .fa-c4 { width: 70px; height: 70px; top: 65%; right: 8%; transform: rotate(-6deg); background: linear-gradient(135deg, #fff, #fde2e0); }
        .fa-c5 { width: 40px; height: 40px; top: 12%; right: 60%; transform: rotate(30deg); background: linear-gradient(135deg, #b56bd4, #884ba0); }
        .fa-trophy { position: absolute; right: 20%; top: 28%; color: rgba(255,255,255,0.12); transform: rotate(-8deg); }
        .featured-content { position: relative; z-index: 2; max-width: 56%; }
        .featured-content h2 { font-size: 36px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.05; margin: 14px 0 10px; }
        .featured-content p { font-size: 13.5px; line-height: 1.55; color: rgba(255,255,255,0.92); margin: 0 0 18px; max-width: 320px; }
        .featured-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgba(0,0,0,0.18); font-size: 11px; font-weight: 600; color: white; }
        .featured-reviewers { display: flex; }
        .featured-reviewers .avatar { width: 30px; height: 30px; margin-left: -8px; border: 2px solid var(--coral); }
        .featured-reviewers .avatar:first-child { margin-left: 0; }
        .quick-tile {
          flex: 0 0 auto;
          background: var(--surface);
          border-radius: var(--r-md);
          padding: 14px;
          display: flex; align-items: center; gap: 14px;
          cursor: pointer;
          transition: all 0.15s;
          border: 1px solid var(--border);
          text-decoration: none;
          color: inherit;
        }
        .quick-tile:hover { background: var(--surface-2); border-color: var(--border-strong); }
        .quick-tile-icon { width: 52px; height: 52px; border-radius: 14px; display: grid; place-items: center; color: white; box-shadow: inset 0 -6px 0 rgba(0,0,0,0.15); flex-shrink: 0; }
        @media (max-width: 980px) {
          .dashboard-content-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        @media (max-width: 720px) {
          .featured-card { min-height: 260px; padding: 18px; }
          .featured-content { max-width: 100%; }
          .featured-content h2 { font-size: 22px; line-height: 1.1; overflow-wrap: break-word; }
          .featured-content p { font-size: 12.5px; }
          .featured-art { width: 100%; opacity: 0.32; }
          .featured-cta-row { flex-wrap: wrap; }
          .featured-meta-btn { display: none; }
          .featured-reviewers { margin-right: auto; }
          .featured-cta-row .spacer { display: none; }
        }
      `}</style>
    </div>
  )
}
