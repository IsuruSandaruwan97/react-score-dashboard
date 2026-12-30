'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '@/components/ui/icons'
import { Modal, ConfirmModal } from '@/components/ui/modal'
import { SlideOver } from '@/components/ui/slideover'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'

interface Admin { id: string; role: string; name: string }
interface EventOption {
  id: string
  name: string
  description: string | null
  banner_color: string
  is_enabled: boolean
  created_at: string
  rounds?: { count: number }[]
  players?: { count: number }[]
}
interface PlayerRow {
  id: string
  field_values: Record<string, string | number>
  added_by: string
  adder_name?: string
  event_id: string
  event_name?: string
  created_at: string
}
interface FieldDef { id: string; field_name: string; field_type: string; is_required: boolean; is_primary: boolean; show_in_table: boolean; order_index: number }

const PAGE_SIZE = 20
type SortKey = string

export function PlayersClient({ admin, events }: { admin: Admin; events: EventOption[] }) {
  const { toast } = useToast()
  const isSuperAdmin = admin.role === 'super_admin'

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [eventSearch, setEventSearch] = useState('')
  const [players, setPlayers] = useState<PlayerRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('addedOn')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [loading, setLoading] = useState(false)

  const [statsTotal, setStatsTotal] = useState(0)
  const [perEventCounts, setPerEventCounts] = useState<Record<string, number>>({})

  const [tableFieldDefs, setTableFieldDefs] = useState<FieldDef[]>([])

  const [editPlayer, setEditPlayer] = useState<PlayerRow | null>(null)
  const [editFieldDefs, setEditFieldDefs] = useState<FieldDef[]>([])
  const [editFieldValues, setEditFieldValues] = useState<Record<string, string>>({})
  const [editSaving, setEditSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<PlayerRow | null>(null)
  const [deleteSaving, setDeleteSaving] = useState(false)

  const [showSelectEvent, setShowSelectEvent] = useState(false)
  const [selectedAddEvent, setSelectedAddEvent] = useState<EventOption | null>(null)
  const [addFieldDefs, setAddFieldDefs] = useState<FieldDef[]>([])
  const [addFieldValues, setAddFieldValues] = useState<Record<string, string>>({})
  const [addErrors, setAddErrors] = useState<Record<string, string>>({})
  const [addFieldsLoading, setAddFieldsLoading] = useState(false)
  const [addFieldsError, setAddFieldsError] = useState<string | null>(null)
  const [addLoading, setAddLoading] = useState(false)
  const [showAddPlayer, setShowAddPlayer] = useState(false)

  const selectedEvent = selectedEventId ? events.find(ev => ev.id === selectedEventId) ?? null : null
  const activeEvents = events.filter(ev => ev.is_enabled).length
  const totalRounds = events.reduce((sum, ev) => sum + (ev.rounds?.[0]?.count ?? 0), 0)

  const filteredEvents = events.filter(ev => {
    if (!eventSearch.trim()) return true
    const q = eventSearch.trim().toLowerCase()
    return ev.name.toLowerCase().includes(q) || (ev.description ?? '').toLowerCase().includes(q)
  })

  useEffect(() => {
    if (!selectedEventId) { setTableFieldDefs([]); return }
    fetch(`/api/events/${selectedEventId}/player-fields`, { cache: 'no-store' })
      .then(r => r.json())
      .then(json => setTableFieldDefs((json.fields ?? []) as FieldDef[]))
      .catch(() => setTableFieldDefs([]))
  }, [selectedEventId])

  const visibleFields = tableFieldDefs.filter(f => f.show_in_table)
  const primaryFieldName = tableFieldDefs.find(f => f.is_primary)?.field_name ?? visibleFields[0]?.field_name ?? null

  function playerLabel(p: PlayerRow) {
    if (!primaryFieldName) return 'Unknown Participant'
    return String(p.field_values[primaryFieldName] ?? '') || 'Unknown Participant'
  }

  const displayedPlayers = useMemo(() => {
    const valueFor = (p: PlayerRow) => {
      if (sortKey === 'addedBy') return (p.adder_name ?? '').toLowerCase()
      if (sortKey === 'addedOn') return p.created_at
      return String(p.field_values[sortKey] ?? '').toLowerCase()
    }
    return [...players].sort((a, b) => {
      const av = valueFor(a)
      const bv = valueFor(b)
      const result = av > bv ? 1 : av < bv ? -1 : 0
      return sortDir === 'asc' ? result : -result
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players, sortDir, sortKey, primaryFieldName])

  function sortBy(key: SortKey) {
    if (sortKey === key) setSortDir(dir => dir === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  function SortTh({ label, k, className }: { label: string; k: SortKey; className?: string }) {
    const active = sortKey === k
    return (
      <th className={className} style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => sortBy(k)}>
        <span className="row" style={{ gap: 4, display: 'inline-flex', alignItems: 'center' }}>
          {label}
          <Icon name={active ? (sortDir === 'asc' ? 'chevU' : 'chevD') : 'chevD'} size={11} style={{ opacity: active ? 1 : 0.3 }} />
        </span>
      </th>
    )
  }

  const fetchStats = useCallback(async () => {
    const q = new URLSearchParams({ page: '1', pageSize: '1', includeStats: '1' })
    const res = await fetch(`/api/players?${q.toString()}`, { cache: 'no-store' })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? 'Failed to load participant stats')
    setStatsTotal((json.statsTotal ?? 0) as number)
    setPerEventCounts((json.perEventCounts ?? {}) as Record<string, number>)
  }, [])

  const fetchPlayers = useCallback(async () => {
    if (!selectedEventId) {
      setPlayers([])
      setTotal(0)
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const q = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        includeStats: '1',
        eventId: selectedEventId,
      })
      if (search.trim()) q.set('search', search.trim())

      const res = await fetch(`/api/players?${q.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load participants')

      setPlayers((json.players ?? []) as PlayerRow[])
      setTotal((json.total ?? 0) as number)
      setStatsTotal((json.statsTotal ?? 0) as number)
      setPerEventCounts((json.perEventCounts ?? {}) as Record<string, number>)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load participants', 'error')
      setPlayers([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [page, search, selectedEventId, toast])

  useEffect(() => {
    fetchStats().catch(err => toast(err instanceof Error ? err.message : 'Failed to load participant stats', 'error'))
  }, [fetchStats, toast])

  useEffect(() => { fetchPlayers() }, [fetchPlayers])
  useEffect(() => { setPage(1) }, [search, selectedEventId])

  async function openEdit(p: PlayerRow) {
    const res = await fetch(`/api/events/${p.event_id}/player-fields`, { cache: 'no-store' })
    const json = await res.json()
    if (!res.ok) { toast(json.error ?? 'Failed to load fields', 'error'); return }
    const defs = (json.fields ?? []) as FieldDef[]
    setEditFieldDefs(defs)
    setEditFieldValues(Object.fromEntries(Object.entries(p.field_values).map(([k, v]) => [k, String(v)])))
    setEditPlayer(p)
  }

  async function handleEdit() {
    if (!editPlayer) return
    setEditSaving(true)
    const res = await fetch(`/api/players/${editPlayer.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fieldValues: editFieldValues, eventName: editPlayer.event_name }),
    })
    setEditSaving(false)
    if (!res.ok) { toast('Failed to update participant', 'error'); return }
    toast('Participant updated!')
    setEditPlayer(null)
    fetchPlayers()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteSaving(true)
    const res = await fetch(`/api/players/${deleteTarget.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventName: deleteTarget.event_name }),
    })
    setDeleteSaving(false)
    if (!res.ok) { toast('Failed to delete participant', 'error'); return }
    toast('Participant deleted')
    setDeleteTarget(null)
    fetchPlayers()
  }

  async function selectEventForAdd(ev: EventOption) {
    setAddFieldsLoading(true)
    setAddFieldsError(null)
    setAddFieldDefs([])
    setAddFieldValues({})
    setAddErrors({})
    setSelectedAddEvent(ev)
    setShowSelectEvent(false)
    setShowAddPlayer(true)

    try {
      const res = await fetch(`/api/events/${ev.id}/player-fields`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load participant fields')

      const defs = (json.fields ?? []) as FieldDef[]
      setAddFieldDefs(defs)
      setAddFieldValues(Object.fromEntries(defs.map(f => [f.field_name, ''])))
      if (defs.length === 0) setAddFieldsError('No participant fields are configured for this event yet.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load participant fields'
      setAddFieldsError(message)
      toast(message, 'error')
    } finally {
      setAddFieldsLoading(false)
    }
  }

  async function handleAdd() {
    if (!selectedAddEvent || addFieldsLoading || addFieldDefs.length === 0) return
    const errs: Record<string, string> = {}
    for (const f of addFieldDefs) {
      if (f.is_required && !addFieldValues[f.field_name]?.trim()) errs[f.field_name] = 'This field is required.'
    }
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return }

    setAddLoading(true)
    const res = await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: selectedAddEvent.id, fieldValues: addFieldValues, eventName: selectedAddEvent.name }),
    })
    setAddLoading(false)
    if (!res.ok) { toast('Failed to add participant', 'error'); return }

    toast('Participant added!')
    setShowAddPlayer(false)
    setSelectedEventId(selectedAddEvent.id)
    setSelectedAddEvent(null)
    setPage(1)
    fetchStats().catch(() => undefined)
  }

  function exportCSV() {
    const rows = displayedPlayers.map((p, i) => ({
      '#': i + 1,
      ...p.field_values,
      Event: p.event_name,
      'Added By': p.adder_name,
      'Added On': format(new Date(p.created_at), 'MMM d, yyyy'),
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Participants')
    XLSX.writeFile(wb, `participants-${selectedEvent?.name.replace(/\s+/g, '_') ?? 'event'}-${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
    fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'EXPORT', targetType: 'players', details: `Exported participants list${selectedEvent ? ` for ${selectedEvent.name}` : ''}` }),
    })
    toast('Participants exported!')
  }

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 14 }}>
        {!selectedEvent ? (
          <>
            <div className="players-controls">
              <div className="bb-search" style={{ flex: 1, padding: '9px 16px' }}>
                <Icon name="search" size={16} />
                <input
                  placeholder="Search events to view registered participants..."
                  value={eventSearch}
                  onChange={e => setEventSearch(e.target.value)}
                />
              </div>
              <button className="btn primary" onClick={() => setShowSelectEvent(true)}>
                <Icon name="plus" size={14} /> Add Participant
              </button>
            </div>

            {filteredEvents.length === 0 ? (
              <div className="bb-card" style={{ padding: 60, textAlign: 'center' }}>
                <Icon name="events" size={42} style={{ color: 'var(--text-3)', marginBottom: 12 }} />
                <h3 style={{ margin: '0 0 6px' }}>No events found</h3>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>Try another event name.</p>
              </div>
            ) : (
              <div className="bb-grid-cards-2">
                {filteredEvents.map(ev => (
                  <div key={ev.id} className="player-event-card">
                    <div className="event-banner" style={{ background: ev.banner_color }}>
                      <div className="event-banner-pattern" />
                      <div className="event-cube event-cube-1" />
                      <div className="event-cube event-cube-2" />
                      <div className="event-cube event-cube-3" />
                      <span className={`badge ${ev.is_enabled ? 'active' : 'disabled'}`} style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.25)', color: 'white' }}>
                        {ev.is_enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <div style={{ padding: 16 }}>
                      <h4 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}>{ev.name}</h4>
                      <p className="muted" style={{ margin: '0 0 14px', fontSize: 12, lineHeight: 1.5, height: 36, overflow: 'hidden' }}>
                        {ev.description || 'View and manage registered participants for this event.'}
                      </p>
                      <div className="row" style={{ gap: 16, marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
                        <Metric icon="players" label="Participants" value={perEventCounts[ev.id] ?? ev.players?.[0]?.count ?? 0} />
                        <Metric icon="scores" label="Rounds" value={ev.rounds?.[0]?.count ?? 0} />
                        <Metric icon="calendar" label="Created" value={format(new Date(ev.created_at), 'MMM d')} />
                      </div>
                      <div className="row">
                        <button className="btn ghost sm" onClick={() => selectEventForAdd(ev)}>
                          <Icon name="plus" size={12} /> Add Participant
                        </button>
                        <div className="spacer" />
                        <button className="btn sm" onClick={() => { setSelectedEventId(ev.id); setSearch('') }}>
                          View Participants <Icon name="arrowR" size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="bb-card flush" style={{ overflow: 'hidden' }}>
              <div className="event-mini-banner" style={{ background: selectedEvent.banner_color }}>
                <div className="event-banner-pattern" />
                <button
                  className="btn ghost sm"
                  style={{ position: 'absolute', top: 16, left: 16, background: 'rgba(0,0,0,0.3)', color: 'white', borderColor: 'transparent' }}
                  onClick={() => { setSelectedEventId(null); setSearch(''); setPlayers([]); setTotal(0) }}
                >
                  <Icon name="chevL" size={12} /> Events
                </button>
              </div>
              <div style={{ padding: '18px 22px' }}>
                <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800 }}>{selectedEvent.name}</h2>
                    <p className="muted" style={{ margin: 0, fontSize: 13 }}>{selectedEvent.description || 'Registered participants for this event.'}</p>
                  </div>
                  <span className={`badge ${selectedEvent.is_enabled ? 'active' : 'disabled'}`}>{selectedEvent.is_enabled ? 'Active' : 'Disabled'}</span>
                </div>
              </div>
            </div>

            <div className="players-controls">
              <div className="bb-search" style={{ flex: 1, padding: '9px 16px' }}>
                <Icon name="search" size={16} />
                <input
                  placeholder={`Search participants in ${selectedEvent.name}...`}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              {isSuperAdmin && (
                <button className="btn ghost" onClick={exportCSV} disabled={displayedPlayers.length === 0}>
                  <Icon name="download" size={14} /> Export CSV
                </button>
              )}
              <button className="btn primary" onClick={() => selectEventForAdd(selectedEvent)}>
                <Icon name="plus" size={14} /> Add Participant
              </button>
            </div>

            <div className="bb-card flush">
              <table className="bb-table">
                <thead>
                  <tr>
                    <th style={{ width: 40 }}>#</th>
                    {visibleFields.map(f => (
                      <SortTh key={f.id} label={f.field_name} k={f.field_name} />
                    ))}
                    <SortTh label="Added By" k="addedBy" className="hide-mobile" />
                    <SortTh label="Added On" k="addedOn" className="hide-mobile" />
                    <th style={{ width: 80 }}></th>
                  </tr>
                </thead>
                {loading ? (
                  <TableSkeleton rows={8} cols={visibleFields.length + 4} />
                ) : (
                  <tbody>
                    {displayedPlayers.length === 0 ? (
                      <tr>
                        <td colSpan={visibleFields.length + 4} style={{ textAlign: 'center', color: 'var(--text-3)', padding: '40px 0' }}>
                          {search ? 'No participants match your search.' : 'No participants registered to this event yet.'}
                        </td>
                      </tr>
                    ) : displayedPlayers.map((p, i) => (
                      <tr key={p.id}>
                        <td className="muted mono">{String((page - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}</td>
                        {visibleFields.map((f, fi) => {
                          const value = String(p.field_values[f.field_name] ?? '—')
                          return (
                            <td key={f.id} style={{ fontSize: 13 }}>
                              {fi === 0 ? (
                                <div className="row" style={{ gap: 10 }}>
                                  <div className={`avatar ${getAvatarColor(playerLabel(p))}`} style={{ width: 28, height: 28, fontSize: 11 }}>
                                    {getInitials(playerLabel(p))}
                                  </div>
                                  <span>{value}</span>
                                </div>
                              ) : f.is_primary ? (
                                <span className="mono" style={{ color: 'var(--coral)' }}>{value}</span>
                              ) : (
                                value
                              )}
                            </td>
                          )
                        })}
                        <td className="muted hide-mobile">{p.adder_name}</td>
                        <td className="muted hide-mobile">{format(new Date(p.created_at), 'MMM d, yyyy')}</td>
                        <td>
                          <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
                            <button className="btn ghost icon-only" style={{ width: 30, height: 30 }} onClick={() => openEdit(p)}>
                              <Icon name="edit" size={12} />
                            </button>
                            {isSuperAdmin && (
                              <button className="btn ghost icon-only" style={{ width: 30, height: 30, color: 'var(--coral)' }} onClick={() => setDeleteTarget(p)}>
                                <Icon name="trash" size={12} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                )}
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
          </>
        )}
      </div>

      <div className="col bb-list-aside" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Participant Stats</h3></div>
          <div style={{ textAlign: 'center', padding: '10px 0 16px' }}>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.02em' }}>{statsTotal}</div>
            <div className="muted" style={{ fontSize: 12 }}>Total participants across all events</div>
          </div>
          <div className="divider" />
          <div className="col" style={{ gap: 10 }}>
            {events.map(ev => (
              <button key={ev.id} className="row player-event-stat" onClick={() => { setSelectedEventId(ev.id); setSearch('') }}>
                <span className="row" style={{ gap: 8, fontSize: 12, color: 'var(--text-2)', minWidth: 0 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: ev.banner_color, flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.name.length > 22 ? `${ev.name.slice(0, 22)}...` : ev.name}</span>
                </span>
                <b style={{ fontSize: 13 }}>{perEventCounts[ev.id] ?? ev.players?.[0]?.count ?? 0}</b>
              </button>
            ))}
            {events.length === 0 && <div className="muted" style={{ fontSize: 13 }}>No events found.</div>}
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h"><h3>At a Glance</h3></div>
          <div className="col" style={{ gap: 12 }}>
            <Mini label="Events" value={events.length} color="coral" />
            <Mini label="Active Events" value={activeEvents} color="voxel" />
            <Mini label="Total Rounds" value={totalRounds} color="gold" />
            {selectedEvent && <Mini label="Selected Event Participants" value={total} color="sky" />}
          </div>
        </div>
      </div>

      <style>{`
        .players-controls { display: flex; gap: 10px; align-items: center; }
        .player-event-card {
          background: var(--surface);
          border-radius: var(--r-md);
          overflow: hidden;
          border: 1px solid var(--border);
          transition: all 0.18s;
        }
        .player-event-card:hover { border-color: var(--border-strong); transform: translateY(-1px); }
        .event-banner,
        .event-mini-banner {
          height: 110px;
          position: relative;
          overflow: hidden;
        }
        .event-mini-banner { height: 92px; }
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
        .player-event-stat {
          justify-content: space-between;
          padding: 0;
          text-align: left;
          cursor: pointer;
        }
        .player-event-stat:hover span:last-child { color: var(--text); }
        @media (max-width: 720px) {
          .players-controls { flex-wrap: wrap; }
          .players-controls > .bb-search { flex: 1 1 100% !important; min-width: 0 !important; }
          .players-controls > .btn { flex: 1 1 auto !important; }
        }
      `}</style>

      <Modal
        open={showSelectEvent}
        onClose={() => setShowSelectEvent(false)}
        title="Which event is this participant for?"
        footer={<button className="btn ghost" onClick={() => setShowSelectEvent(false)}>Cancel</button>}
      >
        <div className="col" style={{ gap: 8 }}>
          {events.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No events available.</div>
          ) : events.map(ev => (
            <button
              key={ev.id}
              className="btn ghost"
              style={{ justifyContent: 'flex-start', gap: 12 }}
              onClick={() => selectEventForAdd(ev)}
            >
              <span style={{ width: 14, height: 14, borderRadius: 4, background: ev.banner_color, flexShrink: 0 }} />
              <span style={{ flex: 1, textAlign: 'left' }}>{ev.name}</span>
              <span className="muted" style={{ fontSize: 11 }}>{perEventCounts[ev.id] ?? ev.players?.[0]?.count ?? 0} participants</span>
            </button>
          ))}
        </div>
      </Modal>

      <SlideOver
        open={showAddPlayer}
        onClose={() => setShowAddPlayer(false)}
        title={`Add Participant - ${selectedAddEvent?.name ?? ''}`}
        footer={
          <>
            <button className="btn ghost" onClick={() => setShowAddPlayer(false)}>Cancel</button>
            <button className="btn primary" onClick={handleAdd} disabled={addLoading || addFieldsLoading || addFieldDefs.length === 0}>
              {addLoading ? 'Adding...' : 'Add Participant'}
            </button>
          </>
        }
      >
        <div className="col" style={{ gap: 14 }}>
          {addFieldsLoading && <div style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading fields...</div>}
          {!addFieldsLoading && addFieldsError && <div style={{ color: 'var(--coral)', fontSize: 13 }}>{addFieldsError}</div>}
          {addFieldDefs.map(f => (
            <div key={f.id} className="field">
              <label>{f.field_name} {f.is_required && <span className="req">*</span>}</label>
              <input
                className={`input${addErrors[f.field_name] ? ' invalid' : ''}`}
                type={f.field_type === 'email' ? 'email' : f.field_type === 'number' ? 'number' : 'text'}
                value={addFieldValues[f.field_name] ?? ''}
                onChange={e => setAddFieldValues(prev => ({ ...prev, [f.field_name]: e.target.value }))}
                placeholder={f.field_name}
              />
              {addErrors[f.field_name] && <span className="err">{addErrors[f.field_name]}</span>}
            </div>
          ))}
          {!addFieldsLoading && !addFieldsError && addFieldDefs.length === 0 && (
            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No participant fields available for this event.</div>
          )}
        </div>
      </SlideOver>

      <SlideOver
        open={!!editPlayer}
        onClose={() => setEditPlayer(null)}
        title="Edit Participant"
        footer={
          <>
            <button className="btn ghost" onClick={() => setEditPlayer(null)}>Cancel</button>
            <button className="btn primary" onClick={handleEdit} disabled={editSaving}>{editSaving ? 'Saving...' : 'Save Changes'}</button>
          </>
        }
      >
        <div className="col" style={{ gap: 14 }}>
          {editFieldDefs.map(f => (
            <div key={f.id} className="field">
              <label>{f.field_name}</label>
              <input
                className="input"
                type={f.field_type === 'email' ? 'email' : f.field_type === 'number' ? 'number' : 'text'}
                value={editFieldValues[f.field_name] ?? ''}
                onChange={e => setEditFieldValues(prev => ({ ...prev, [f.field_name]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      </SlideOver>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Participant"
        message="Are you sure you want to delete this participant? Their scores will also be deleted."
        confirmLabel="Delete Participant"
        danger
        loading={deleteSaving}
      />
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

function Mini({ label, value, color }: { label: string; value: string | number; color: 'coral' | 'voxel' | 'gold' | 'sky' }) {
  const colors = { coral: 'var(--coral)', voxel: 'var(--voxel)', gold: 'var(--gold)', sky: 'var(--sky)' }
  return (
    <div className="row" style={{ justifyContent: 'space-between' }}>
      <span className="muted" style={{ fontSize: 12.5 }}>{label}</span>
      <b style={{ fontSize: 15, color: colors[color] }}>{value}</b>
    </div>
  )
}
