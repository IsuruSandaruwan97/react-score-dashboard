'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icons'
import { Toggle } from '@/components/ui/toggle'
import { Pagination } from '@/components/ui/pagination'
import { useToast } from '@/components/ui/toast'
import { Skeleton } from '@/components/ui/skeleton'
import { Select } from '@/components/ui/select'
import { format } from 'date-fns'

interface Admin { id: string; role: string; name: string }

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

interface Stats {
  total: number
  active: number
  disabled: number
  totalRounds: number
  totalPlayers: number
}

const PAGE_SIZE = 8

export function EventsClient({
  admin,
  initialEvents = [],
  initialTotal = 0,
  initialStats = null,
}: {
  admin: Admin
  initialEvents?: EventRow[]
  initialTotal?: number
  initialStats?: Stats | null
}) {
  const hasServerData = initialStats !== null
  const { toast } = useToast()
  const [events, setEvents] = useState<EventRow[]>(hasServerData ? initialEvents : [])
  const [total, setTotal] = useState(hasServerData ? initialTotal : 0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [loading, setLoading] = useState(!hasServerData)
  const [stats, setStats] = useState<Stats | null>(hasServerData ? initialStats : null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const skipInitialFetch = useRef(hasServerData)

  const isSuperAdmin = admin.role === 'super_admin'

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const q = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        status: statusFilter,
        includeStats: '1',
      })
      if (search.trim()) q.set('search', search.trim())

      const res = await fetch(`/api/events?${q.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load events')

      setEvents((json.events ?? []) as EventRow[])
      setTotal((json.total ?? 0) as number)
      setStats((json.stats ?? null) as Stats | null)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load events', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, toast])

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false
      return
    }
    fetchEvents()
  }, [fetchEvents])

  // Debounce search
  useEffect(() => {
    setPage(1)
  }, [search, statusFilter])

  async function toggleEvent(id: string, current: boolean) {
    setTogglingId(id)
    const eventName = events.find(e => e.id === id)?.name ?? ''
    const res = await fetch(`/api/events/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_enabled: !current, name: eventName }),
    })
    setTogglingId(null)
    if (!res.ok) { toast('Failed to update event', 'error'); return }
    toast(`Event ${current ? 'disabled' : 'enabled'}`)
    fetchEvents()
  }

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 14 }}>
        <div className="events-controls">
          <div className="bb-search" style={{ minWidth: 0, flex: 1, padding: '9px 16px' }}>
            <Icon name="search" size={16} />
            <input
              placeholder="Search events..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Select
            width={160}
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'active', label: 'Active' },
              { value: 'disabled', label: 'Disabled' },
            ]}
          />
          <div className="row" style={{ background: 'var(--surface)', borderRadius: 11, padding: 3, border: '1px solid var(--border)' }}>
            <button
              type="button"
              className={`btn xs ${view === 'grid' ? 'primary' : 'ghost'}`}
              style={{ borderColor: 'transparent' }}
              onClick={() => setView('grid')}
              aria-label="Grid view"
            >
              <Icon name="grid" size={14} />
            </button>
            <button
              type="button"
              className={`btn xs ${view === 'list' ? 'primary' : 'ghost'}`}
              style={{ borderColor: 'transparent' }}
              onClick={() => setView('list')}
              aria-label="List view"
            >
              <Icon name="list" size={14} />
            </button>
          </div>
          {isSuperAdmin && (
            <Link href="/events/create" className="btn primary events-create-btn">
              <Icon name="plus" size={16} /> Create Event
            </Link>
          )}
        </div>

        {loading ? (
          <div className="bb-grid-cards-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="event-card">
                <Skeleton height={110} style={{ borderRadius: 0 }} />
                <div style={{ padding: 16 }}>
                  <Skeleton height={16} width="70%" style={{ marginBottom: 12 }} />
                  <Skeleton height={10} width="92%" style={{ marginBottom: 8 }} />
                  <Skeleton height={10} width="60%" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bb-card" style={{ padding: 60, textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 14, opacity: 0.3 }}>
              <Icon name="events" size={48} />
            </div>
            <h3 style={{ margin: '0 0 6px' }}>No events found</h3>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>Try adjusting your filters or create a new event to get started.</p>
            {isSuperAdmin && (
              <Link href="/events/create" className="btn primary" style={{ marginTop: 18 }}>
                <Icon name="plus" size={16} /> Create your first event
              </Link>
            )}
          </div>
        ) : view === 'grid' ? (
          <div className="bb-grid-cards-2">
            {events.map(event => (
              <EventCard
                key={event.id}
                event={event}
                isSuperAdmin={isSuperAdmin}
                toggling={togglingId === event.id}
                onToggle={() => toggleEvent(event.id, event.is_enabled)}
              />
            ))}
          </div>
        ) : (
          <div className="bb-card flush">
            <table className="bb-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Rounds</th>
                  <th>Participants</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {events.map(event => (
                  <tr key={event.id}>
                    <td>
                      <div className="row" style={{ gap: 12 }}>
                        <span style={{ width: 30, height: 30, borderRadius: 8, background: event.banner_color, boxShadow: 'inset 0 -5px 0 rgba(0,0,0,0.15)' }} />
                        <div>
                          <div style={{ fontWeight: 600 }}>{event.name}</div>
                          <div className="muted" style={{ fontSize: 11, marginTop: 1 }}>{event.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="muted">{event.rounds?.[0]?.count ?? 0}</td>
                    <td className="muted">{event.players?.[0]?.count ?? 0}</td>
                    <td className="muted">{format(new Date(event.created_at), 'MMM d, yyyy')}</td>
                    <td><span className={`badge ${event.is_enabled ? 'active' : 'disabled'}`}>{event.is_enabled ? 'Active' : 'Disabled'}</span></td>
                    <td style={{ textAlign: 'right' }}><Link href={`/events/${event.id}`} className="btn xs">View Details</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && events.length > 0 && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
        )}
      </div>

      <div className="col bb-list-aside" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>At a Glance</h3></div>
          <div className="col" style={{ gap: 14 }}>
            {stats ? (
              <>
                <SummaryRow label="Total Events" value={stats.total} color="coral" />
                <SummaryRow label="Active" value={stats.active} color="voxel" />
                <SummaryRow label="Disabled" value={stats.disabled} color="dim" />
                <div className="divider" />
                <SummaryRow label="Total Rounds" value={stats.totalRounds} color="gold" />
                <SummaryRow label="Total Participants" value={stats.totalPlayers} color="sky" />
              </>
            ) : (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} height={14} />
              ))
            )}
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h"><h3>Quick Tip</h3></div>
          <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <div className="avatar coral" style={{ width: 36, height: 36 }}>
              <Icon name="info" size={16} />
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.5 }}>
              Events are created in <b>DISABLED</b> state by default. Use the toggle on each card to make an event scoreable.
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .events-controls { display: flex; gap: 10px; align-items: center; }
        @media (max-width: 720px) {
          .events-controls { flex-wrap: wrap; }
          .events-controls > .bb-search { flex: 1 1 100% !important; min-width: 0 !important; }
          .events-controls > :not(.bb-search) { flex: 0 0 auto; }
          .events-create-btn { flex: 1 1 auto !important; }
        }
      `}</style>
    </div>
  )
}

function EventCard({
  event,
  isSuperAdmin,
  toggling,
  onToggle,
}: {
  event: EventRow
  isSuperAdmin: boolean
  toggling: boolean
  onToggle: () => void
}) {
  const rounds = event.rounds?.[0]?.count ?? 0
  const players = event.players?.[0]?.count ?? 0

  return (
    <div className="event-card">
      <div className="event-banner" style={{ background: event.banner_color }}>
        <div className="event-banner-pattern" />
        <div className="event-cube event-cube-1" />
        <div className="event-cube event-cube-2" />
        <div className="event-cube event-cube-3" />
        <span
          className={`badge ${event.is_enabled ? 'active' : 'disabled'}`}
          style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.25)', color: 'white' }}
        >
          {event.is_enabled ? 'Active' : 'Disabled'}
        </span>
      </div>
      <div style={{ padding: 16 }}>
        <h4 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}>{event.name}</h4>
        <p className="muted" style={{ margin: '0 0 14px', fontSize: 12, lineHeight: 1.5, height: 36, overflow: 'hidden' }}>
          {event.description || 'No description provided.'}
        </p>
        <div className="row" style={{ gap: 16, marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
          <Metric icon="scores" label="Rounds" value={rounds} />
          <Metric icon="players" label="Participants" value={players} />
          <Metric icon="calendar" label="Created" value={format(new Date(event.created_at), 'MMM d')} />
        </div>
        <div className="row">
          {isSuperAdmin && (
            <div className="row" style={{ gap: 8, fontSize: 12, color: 'var(--text-2)' }}>
              <Toggle checked={event.is_enabled} onChange={onToggle} disabled={toggling} />
              <span>{event.is_enabled ? 'Enabled' : 'Disabled'}</span>
            </div>
          )}
          <div className="spacer" />
          <Link href={`/events/${event.id}`} className="btn sm">View Details <Icon name="arrowR" size={12} /></Link>
        </div>
      </div>
      <style>{`
        .event-card {
          background: var(--surface);
          border-radius: var(--r-md);
          overflow: hidden;
          border: 1px solid var(--border);
          transition: all 0.18s;
        }
        .event-card:hover { border-color: var(--border-strong); transform: translateY(-1px); }
        .event-banner {
          height: 110px;
          position: relative;
          overflow: hidden;
        }
        .event-banner-pattern {
          position: absolute; inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px);
          background-size: 20px 20px;
        }
        .event-cube {
          position: absolute;
          border-radius: 8px;
          box-shadow: 0 6px 14px -4px rgba(0,0,0,0.35), inset 0 -4px 0 rgba(0,0,0,0.15);
        }
        .event-cube-1 { width: 42px; height: 42px; top: 28px; right: 26px; background: linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.7)); transform: rotate(-10deg); }
        .event-cube-2 { width: 30px; height: 30px; top: 60px; right: 70px; background: linear-gradient(135deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6)); transform: rotate(15deg); }
        .event-cube-3 { width: 24px; height: 24px; top: 18px; right: 80px; background: linear-gradient(135deg, #f5b945, #c98a1c); transform: rotate(8deg); }
      `}</style>
    </div>
  )
}

function Metric({ icon, label, value }: { icon: string; label: string; value: string | number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--text-2)' }}>
      <Icon name={icon} size={14} />
      <span><b style={{ color: 'var(--text)' }}>{value}</b> {label}</span>
    </div>
  )
}

function SummaryRow({ label, value, color }: { label: string; value: number; color: 'coral' | 'voxel' | 'gold' | 'sky' | 'dim' }) {
  const colorMap = {
    coral: 'var(--coral)',
    voxel: 'var(--voxel)',
    gold: 'var(--gold)',
    sky: 'var(--sky)',
    dim: 'var(--text-3)',
  }
  return (
    <div className="row" style={{ justifyContent: 'space-between' }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-2)' }}>
        <span style={{ width: 8, height: 8, borderRadius: 2, background: colorMap[color] }} />
        {label}
      </span>
      <b style={{ fontSize: 18, fontWeight: 800 }}>{value}</b>
    </div>
  )
}
