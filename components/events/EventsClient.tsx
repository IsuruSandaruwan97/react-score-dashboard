'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Icon } from '@/components/ui/icons'
import { Badge } from '@/components/ui/badge'
import { Toggle } from '@/components/ui/toggle'
import { Pagination } from '@/components/ui/pagination'
import { useToast } from '@/components/ui/toast'
import { Skeleton } from '@/components/ui/skeleton'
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

const PAGE_SIZE = 9

export function EventsClient({ admin }: { admin: Admin }) {
  const { toast } = useToast()
  const [events, setEvents] = useState<EventRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<Stats | null>(null)

  const isSuperAdmin = admin.role === 'super_admin'

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from('events')
      .select('id, name, description, banner_color, is_enabled, created_at, rounds:rounds(count), players:players(count)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    if (!isSuperAdmin) query = query.eq('is_enabled', true)
    if (search) query = query.ilike('name', `%${search}%`)
    if (statusFilter === 'active') query = query.eq('is_enabled', true)
    else if (statusFilter === 'disabled') query = query.eq('is_enabled', false)

    const { data, count } = await query
    setEvents((data ?? []) as EventRow[])
    setTotal(count ?? 0)
    setLoading(false)
  }, [page, search, statusFilter, isSuperAdmin])

  const fetchStats = useCallback(async () => {
    const supabase = createClient()
    const [
      { count: total },
      { count: active },
      { count: totalRounds },
      { count: totalPlayers },
    ] = await Promise.all([
      supabase.from('events').select('*', { count: 'exact', head: true }),
      supabase.from('events').select('*', { count: 'exact', head: true }).eq('is_enabled', true),
      supabase.from('rounds').select('*', { count: 'exact', head: true }),
      supabase.from('players').select('*', { count: 'exact', head: true }),
    ])
    setStats({
      total: total ?? 0,
      active: active ?? 0,
      disabled: (total ?? 0) - (active ?? 0),
      totalRounds: totalRounds ?? 0,
      totalPlayers: totalPlayers ?? 0,
    })
  }, [])

  useEffect(() => { fetchEvents() }, [fetchEvents])
  useEffect(() => { fetchStats() }, [fetchStats])

  // Debounce search
  useEffect(() => {
    setPage(1)
  }, [search, statusFilter])

  async function toggleEvent(id: string, current: boolean) {
    const supabase = createClient()
    const { error } = await supabase
      .from('events')
      .update({ is_enabled: !current })
      .eq('id', id)
    if (error) { toast('Failed to update event', 'error'); return }

    // Log action
    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: current ? 'DISABLE' : 'ENABLE',
        targetType: 'event',
        targetId: id,
        details: `${current ? 'Disabled' : 'Enabled'} event: ${events.find(e => e.id === id)?.name}`,
      }),
    })

    toast(`Event ${current ? 'disabled' : 'enabled'}`)
    fetchEvents()
    fetchStats()
  }

  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <div className="col" style={{ gap: 18 }}>
        {/* Filter bar */}
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div className="bb-search" style={{ flex: 1, minWidth: 200, maxWidth: 400 }}>
            <Icon name="search" size={16} />
            <input
              placeholder="Search events..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ width: 160 }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
          {isSuperAdmin && (
            <Link href="/dashboard/events/create" className="btn primary">
              <Icon name="plus" size={16} /> Create Event
            </Link>
          )}
        </div>

        {/* Events grid */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bb-card">
                <Skeleton height={12} width="70%" style={{ marginBottom: 12 }} />
                <Skeleton height={8} width="50%" style={{ marginBottom: 8 }} />
                <Skeleton height={8} width="40%" />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bb-card center" style={{ padding: '60px 0', flexDirection: 'column', gap: 12 }}>
            <Icon name="events" size={40} style={{ color: 'var(--text-3)' }} />
            <div style={{ fontSize: 18, fontWeight: 700 }}>No events yet</div>
            <div style={{ color: 'var(--text-3)', fontSize: 14 }}>
              {search || statusFilter !== 'all' ? 'No events match your filters.' : 'Create your first event to get started.'}
            </div>
            {isSuperAdmin && !search && statusFilter === 'all' && (
              <Link href="/dashboard/events/create" className="btn primary" style={{ marginTop: 8 }}>
                <Icon name="plus" size={16} /> Create Event
              </Link>
            )}
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
              {events.map(event => (
                <div key={event.id} className="bb-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Color banner */}
                  <div style={{
                    height: 6, borderRadius: 4,
                    background: event.banner_color,
                    marginBottom: 4,
                  }} />
                  {/* Event name */}
                  <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.3 }}>{event.name}</div>
                  {/* Meta */}
                  <div className="row" style={{ gap: 16, color: 'var(--text-3)', fontSize: 13 }}>
                    <span><b style={{ color: 'var(--text-2)' }}>{event.rounds?.[0]?.count ?? 0}</b> rounds</span>
                    <span><b style={{ color: 'var(--text-2)' }}>{event.players?.[0]?.count ?? 0}</b> players</span>
                  </div>
                  {/* Status + toggle */}
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <Badge variant={event.is_enabled ? 'active' : 'disabled'}>
                      {event.is_enabled ? 'Active' : 'Disabled'}
                    </Badge>
                    {isSuperAdmin && (
                      <Toggle
                        checked={event.is_enabled}
                        onChange={() => toggleEvent(event.id, event.is_enabled)}
                      />
                    )}
                  </div>
                  {/* Actions */}
                  <Link href={`/dashboard/events/${event.id}`} className="btn sm ghost" style={{ textAlign: 'center', marginTop: 'auto' }}>
                    View Details &rarr;
                  </Link>
                </div>
              ))}
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
          </>
        )}
      </div>

      {/* Right panel stats */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Event Summary</h3></div>
          <div className="col" style={{ gap: 10 }}>
            {stats ? (
              <>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-3)' }}>Total Events</span>
                  <b>{stats.total}</b>
                </div>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-3)' }}>Active</span>
                  <b style={{ color: 'var(--voxel)' }}>{stats.active}</b>
                </div>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-3)' }}>Disabled</span>
                  <b style={{ color: 'var(--text-3)' }}>{stats.disabled}</b>
                </div>
                <div className="divider" />
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-3)' }}>Total Rounds</span>
                  <b>{stats.totalRounds}</b>
                </div>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-3)' }}>Total Players</span>
                  <b>{stats.totalPlayers}</b>
                </div>
              </>
            ) : (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} height={14} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
