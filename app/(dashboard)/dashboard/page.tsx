import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { Icon } from '@/components/ui/icons'
import { ActionTag } from '@/components/ui/badge'
import { formatRelativeTime, getInitials } from '@/lib/utils'
import type { AuditLog } from '@/types'
import { format } from 'date-fns'

const AVATAR_COLORS = ['coral', 'voxel', 'gold', 'sky', 'plum']

function adminColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

function actionVerb(a: string) {
  const verbs: Record<string, string> = {
    LOGIN: 'logged in', LOGOUT: 'logged out', CREATE: 'created',
    UPDATE: 'updated', DELETE: 'deleted', ENABLE: 'enabled',
    DISABLE: 'disabled', UPLOAD: 'uploaded', EXPORT: 'exported',
  }
  return verbs[a] || a.toLowerCase()
}

export default async function DashboardPage() {
  const [supabase, admin] = await Promise.all([
    Promise.resolve(createServiceClient()),
    requireCurrentAdmin(),
  ])

  const [
    { count: totalEvents },
    { count: activeEvents },
    { count: totalPlayers },
    { count: totalAdmins },
    { data: eventsRaw },
    { data: recentActivity },
    { data: adminsRaw },
  ] = await Promise.all([
    supabase.from('events').select('*', { count: 'exact', head: true }),
    supabase.from('events').select('*', { count: 'exact', head: true }).eq('is_enabled', true),
    supabase.from('players').select('*', { count: 'exact', head: true }),
    supabase.from('admins').select('*', { count: 'exact', head: true }),
    supabase
      .from('events')
      .select('id, name, banner_color, is_enabled, created_at, description, rounds:rounds(count), players:players(count)')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('admins')
      .select('id, full_name, email, role, last_active_at')
      .eq('is_active', true)
      .order('full_name')
      .limit(6),
  ])

  const events = eventsRaw ?? []
  const logs = (recentActivity ?? []) as AuditLog[]
  const admins = adminsRaw ?? []
  const featuredEvent = events[0] as Record<string, unknown> | undefined
  const quickEvents = events.slice(1, 4) as Record<string, unknown>[]
  const recentEvents = events.slice(0, 4) as Record<string, unknown>[]

  // Top players: query from first active event
  let topPlayers: Array<{ id: string; ign: string; total: number; rank: number }> = []
  const firstActiveEvent = events.find((e: Record<string, unknown>) => e.is_enabled)
  if (firstActiveEvent) {
    const { data: playersData } = await supabase
      .from('players')
      .select('id, field_values, scores(score)')
      .eq('event_id', firstActiveEvent.id as string)
      .limit(50)

    topPlayers = (playersData ?? [])
      .map((p: { id: string; field_values: Record<string, string>; scores: { score: number }[] | null }) => ({
        id: p.id,
        ign: p.field_values?.['IGN'] || p.field_values?.['ign'] || 'Unknown',
        total: (p.scores ?? []).reduce((s, sc) => s + (sc.score ?? 0), 0),
        rank: 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)
      .map((p, i) => ({ ...p, rank: i + 1 }))
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      {/* Stat cards */}
      <div className="stat-grid">
        <div className="stat accent">
          <div className="lbl">Total Events</div>
          <div className="val">{totalEvents ?? 0}</div>
          <div className="sub">All time</div>
          <div className="ico"><Icon name="events" size={18} /></div>
        </div>
        <div className="stat">
          <div className="lbl">Active Events</div>
          <div className="val">{activeEvents ?? 0}</div>
          <div className="sub">Currently enabled</div>
          <div className="ico"><Icon name="flame" size={18} /></div>
        </div>
        <div className="stat">
          <div className="lbl">Total Players</div>
          <div className="val">{totalPlayers ?? 0}</div>
          <div className="sub">Across all events</div>
          <div className="ico"><Icon name="players" size={18} /></div>
        </div>
        <div className="stat">
          <div className="lbl">{admin?.role === 'super_admin' ? 'Total Admins' : 'Active Sessions'}</div>
          <div className="val">{admin?.role === 'super_admin' ? (totalAdmins ?? 0) : 1}</div>
          <div className="sub">{admin?.role === 'super_admin' ? 'Registered admins' : 'Current session'}</div>
          <div className="ico"><Icon name="admins" size={18} /></div>
        </div>
      </div>

      {/* Hero + side stack */}
      {featuredEvent && (
        <div className="bb-grid-2col">
          {/* Featured event hero */}
          <div className="featured-card">
            <div className="featured-bg" />
            <div className="featured-art">
              <div className="fa-cube fa-c1" />
              <div className="fa-cube fa-c2" />
              <div className="fa-cube fa-c3" />
              <div className="fa-cube fa-c4" />
              <div className="fa-cube fa-c5" />
              <div className="fa-trophy"><Icon name="trophy" size={140} stroke={1.2} /></div>
            </div>
            <div className="featured-content">
              <div className="row" style={{ gap: 8 }}>
                <span className="badge live" style={{ background: 'white', color: 'var(--coral)' }}>
                  <Icon name="flame" size={12} /> Featured
                </span>
                <span className="featured-chip">
                  <span style={{ width: 14, height: 14, borderRadius: 4, background: '#2d1518', display: 'grid', placeItems: 'center', color: 'white', fontSize: 8, fontWeight: 900 }}>M</span>
                  Minecraft Java
                </span>
                <span className="featured-chip">
                  <span style={{ width: 14, height: 14, borderRadius: 4, background: '#1a1a2e', display: 'grid', placeItems: 'center', color: 'var(--voxel)', fontSize: 9, fontWeight: 900 }}>‹/›</span>
                  Live Scoring
                </span>
              </div>
              <h2>{featuredEvent.name as string}</h2>
              <p>{(featuredEvent.description as string) || 'Multi-round scoring event with live leaderboards and real-time updates.'}</p>
              <div className="row featured-cta-row" style={{ gap: 12, alignItems: 'center' }}>
                <div className="featured-reviewers">
                  <div className="avatar coral">KS</div>
                  <div className="avatar voxel">EQ</div>
                  <div className="avatar gold">RR</div>
                </div>
                <button className="btn featured-meta-btn" style={{ background: 'white', color: 'var(--coral)', borderColor: 'transparent', whiteSpace: 'nowrap' }}>
                  <Icon name="star" size={14} /> {(featuredEvent.players as { count: number }[])?.[0]?.count ?? 0} Players · {(featuredEvent.rounds as { count: number }[])?.[0]?.count ?? 0} Rounds
                </button>
                <div className="spacer" />
                <Link href={`/events/${featuredEvent.id as string}`} className="btn primary" style={{ background: 'white', color: 'var(--coral)', whiteSpace: 'nowrap' }}>
                  Open Event <Icon name="arrowR" size={14} />
                </Link>
              </div>
            </div>
          </div>

          {/* Quick event tiles */}
          <div className="col" style={{ gap: 10 }}>
            {quickEvents.map(ev => (
              <Link key={ev.id as string} href={`/events/${ev.id as string}`} className="quick-tile">
                <div className="quick-tile-icon" style={{ background: (ev.banner_color as string) || 'var(--coral)' }}>
                  <Icon name="cube" size={22} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{ev.name as string}</div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    {(ev.rounds as { count: number }[])?.[0]?.count ?? 0} rounds · {(ev.players as { count: number }[])?.[0]?.count ?? 0} players · {ev.is_enabled ? 'Active' : 'Disabled'}
                  </div>
                </div>
                <Icon name="chevR" size={18} />
              </Link>
            ))}
            {quickEvents.length === 0 && (
              <div className="bb-card" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                No other events yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Two-column main */}
      <div className="bb-grid-2col">
        <div className="col" style={{ gap: 18 }}>
          {/* Recent Events */}
          <div className="bb-card flush">
            <div className="card-h" style={{ padding: '20px 22px 0' }}>
              <h3>Recent Events</h3>
              <Link href="/events" className="link">View All <Icon name="arrowR" size={14} /></Link>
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
                      <th style={{ width: 90 }}>Players</th>
                      <th style={{ width: 110 }}>Status</th>
                      <th style={{ width: 80 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEvents.map(e => (
                      <tr key={e.id as string}>
                        <td>
                          <div className="row" style={{ gap: 12 }}>
                            <span style={{ width: 28, height: 28, borderRadius: 7, background: (e.banner_color as string) || 'var(--coral)', flexShrink: 0, display: 'block', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.15)' }} />
                            <div style={{ minWidth: 0, lineHeight: 1.3 }}>
                              <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name as string}</div>
                              <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>{format(new Date(e.created_at as string), 'MMM d, yyyy')}</div>
                            </div>
                          </div>
                        </td>
                        <td className="muted">{(e.rounds as { count: number }[])?.[0]?.count ?? 0}</td>
                        <td className="muted">{(e.players as { count: number }[])?.[0]?.count ?? 0}</td>
                        <td>
                          <span className={`badge ${e.is_enabled ? 'active' : 'disabled'}`}>
                            {e.is_enabled && <span className="pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />}
                            {e.is_enabled ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td><Link href={`/events/${e.id as string}`} className="btn xs">View</Link></td>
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
              <Link href="/audit-log" className="link">View Full Audit Log <Icon name="arrowR" size={14} /></Link>
            </div>
            <div className="col" style={{ gap: 4 }}>
              {logs.length === 0 ? (
                <div className="center" style={{ padding: '20px 0', color: 'var(--text-3)', fontSize: 13 }}>No activity yet.</div>
              ) : logs.map(log => (
                <div key={log.id} className="activity-row">
                  <div className={`avatar ${adminColor(log.admin_name || '')}`} style={{ width: 34, height: 34, fontSize: 11 }}>
                    {getInitials(log.admin_name || '')}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5 }}>
                      <b>{log.admin_name}</b> <span className="muted">{actionVerb(log.action)}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.details}
                    </div>
                  </div>
                  <span style={{ flexShrink: 0 }}><ActionTag action={log.action} /></span>
                  <div className="muted" style={{ fontSize: 11, width: 80, textAlign: 'right', flexShrink: 0 }}>
                    {formatRelativeTime(log.created_at)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 18 }}>
          {/* Top Players */}
          <div className="bb-card">
            <div className="card-h">
              <h3>Top Players</h3>
            </div>
            {topPlayers.length === 0 ? (
              <div className="center" style={{ padding: '32px 0', color: 'var(--text-3)', fontSize: 13 }}>No scores yet. Enter scores to see rankings.</div>
            ) : (
              <div className="col" style={{ gap: 8 }}>
                {topPlayers.map((p, i) => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0' }}>
                    <div style={{
                      width: 26, height: 26, borderRadius: 8,
                      display: 'grid', placeItems: 'center',
                      fontSize: 12, fontWeight: 800, flexShrink: 0,
                      background: i === 0 ? 'linear-gradient(135deg, #f5b945, #c98a1c)' : i === 1 ? 'linear-gradient(135deg, #c8c8c8, #999)' : i === 2 ? 'linear-gradient(135deg, #cd7f32, #8b5a1e)' : 'var(--surface-2)',
                      color: i < 2 ? '#2d1518' : i === 2 ? 'white' : 'var(--text-3)',
                    }}>{p.rank}</div>
                    <div className={`avatar ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`} style={{ width: 32, height: 32 }}>
                      {p.ign.slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{p.ign}</div>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>{p.total}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Online Admins */}
          <div className="bb-card">
            <div className="card-h">
              <h3>Online Admins</h3>
              <span className="badge live"><span className="pulse" />{admins.length} active</span>
            </div>
            <div className="col" style={{ gap: 8 }}>
              {admins.length === 0 ? (
                <div className="muted" style={{ fontSize: 13 }}>No admins found.</div>
              ) : admins.map((a: Record<string, unknown>, i: number) => (
                <div key={a.id as string} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0' }}>
                  <div style={{ position: 'relative' }}>
                    <div className={`avatar ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`} style={{ width: 34, height: 34 }}>
                      {getInitials(a.full_name as string)}
                    </div>
                    <span style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, borderRadius: '50%', background: 'var(--voxel)', border: '2px solid var(--surface)' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{a.full_name as string}</div>
                    <div className="muted" style={{ fontSize: 11 }}>{a.role === 'super_admin' ? 'Super Admin' : 'Admin'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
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
        .quick-tile {
          flex: 1;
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
        .activity-row { display: flex; align-items: center; gap: 12px; padding: 10px 6px; border-radius: 10px; transition: background 0.15s; }
        .activity-row:hover { background: rgba(255,255,255,0.02); }
      `}</style>
    </div>
  )
}
