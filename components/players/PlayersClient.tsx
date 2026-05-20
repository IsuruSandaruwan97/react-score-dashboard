'use client'

import { useState, useEffect, useCallback } from 'react'
import { Icon } from '@/components/ui/icons'
import { Badge } from '@/components/ui/badge'
import { Modal, ConfirmModal } from '@/components/ui/modal'
import { SlideOver } from '@/components/ui/slideover'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton, Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'

interface Admin { id: string; role: string; name: string }
interface EventOption { id: string; name: string; banner_color: string }
interface PlayerRow {
  id: string
  field_values: Record<string, string | number>
  added_by: string
  adder_name?: string
  event_id: string
  event_name?: string
  created_at: string
}
interface FieldDef { id: string; field_name: string; field_type: string; is_required: boolean; order_index: number }

const PAGE_SIZE = 20

type SortKey = 'fullName' | 'email' | 'ign' | 'event' | 'addedBy' | 'addedOn'

export function PlayersClient({ admin, events }: { admin: Admin; events: EventOption[] }) {
  const { toast } = useToast()
  const isSuperAdmin = admin.role === 'super_admin'

  const [players, setPlayers] = useState<PlayerRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [eventFilter, setEventFilter] = useState('all')
  const [sortKey, setSortKey] = useState<SortKey>('addedOn')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [loading, setLoading] = useState(true)

  // Stats
  const [statsTotal, setStatsTotal] = useState(0)
  const [perEventCounts, setPerEventCounts] = useState<Record<string, number>>({})

  // Edit / delete state
  const [editPlayer, setEditPlayer] = useState<PlayerRow | null>(null)
  const [editFieldDefs, setEditFieldDefs] = useState<FieldDef[]>([])
  const [editFieldValues, setEditFieldValues] = useState<Record<string, string>>({})
  const [editSaving, setEditSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<PlayerRow | null>(null)
  const [deleteSaving, setDeleteSaving] = useState(false)

  // Add player state
  const [showSelectEvent, setShowSelectEvent] = useState(false)
  const [selectedAddEvent, setSelectedAddEvent] = useState<EventOption | null>(null)
  const [addFieldDefs, setAddFieldDefs] = useState<FieldDef[]>([])
  const [addFieldValues, setAddFieldValues] = useState<Record<string, string>>({})
  const [addErrors, setAddErrors] = useState<Record<string, string>>({})
  const [addFieldsLoading, setAddFieldsLoading] = useState(false)
  const [addFieldsError, setAddFieldsError] = useState<string | null>(null)
  const [addLoading, setAddLoading] = useState(false)
  const [showAddPlayer, setShowAddPlayer] = useState(false)

  const fetchPlayers = useCallback(async () => {
    setLoading(true)
    try {
      const q = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        includeStats: '1',
      })
      if (eventFilter !== 'all') q.set('eventId', eventFilter)
      if (search.trim()) q.set('search', search.trim())

      const res = await fetch(`/api/players?${q.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load players')

      setPlayers((json.players ?? []) as PlayerRow[])
      setTotal((json.total ?? 0) as number)
      setStatsTotal((json.statsTotal ?? 0) as number)
      setPerEventCounts((json.perEventCounts ?? {}) as Record<string, number>)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load players', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, search, eventFilter, toast])

  useEffect(() => { fetchPlayers() }, [fetchPlayers])
  useEffect(() => { setPage(1) }, [search, eventFilter])

  function sortBy(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  function SortTh({ label, k }: { label: string; k: SortKey }) {
    const active = sortKey === k
    return (
      <th
        style={{ cursor: 'pointer', userSelect: 'none' }}
        onClick={() => sortBy(k)}
      >
        <span className="row" style={{ gap: 4, display: 'inline-flex', alignItems: 'center' }}>
          {label}
          {active && <Icon name={sortDir === 'asc' ? 'chevU' : 'chevD'} size={12} />}
        </span>
      </th>
    )
  }

  async function openEdit(p: PlayerRow) {
    const res = await fetch(`/api/events/${p.event_id}/player-fields`, { cache: 'no-store' })
    const json = await res.json()
    if (!res.ok) { toast(json.error ?? 'Failed to load fields', 'error'); return }
    const defs = (json.fields ?? []) as FieldDef[]
    setEditFieldDefs(defs ?? [])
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
    if (!res.ok) { toast('Failed to update player', 'error'); return }
    toast('Player updated!')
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
    if (!res.ok) { toast('Failed to delete player', 'error'); return }
    toast('Player deleted')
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
      if (!res.ok) throw new Error(json.error ?? 'Failed to load player fields')

      const defs = (json.fields ?? []) as FieldDef[]
      setAddFieldDefs(defs)
      setAddFieldValues(Object.fromEntries(defs.map(f => [f.field_name, ''])))
      if (defs.length === 0) {
        setAddFieldsError('No player fields are configured for this event yet.')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load player fields'
      setAddFieldsError(message)
      toast(message, 'error')
    } finally {
      setAddFieldsLoading(false)
    }
  }

  async function handleAdd() {
    if (!selectedAddEvent) return
    if (addFieldsLoading || addFieldDefs.length === 0) return
    const errs: Record<string, string> = {}
    for (const f of addFieldDefs) {
      if (f.is_required && !addFieldValues[f.field_name]?.trim()) {
        errs[f.field_name] = 'This field is required.'
      }
    }
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return }
    setAddLoading(true)
    const res = await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: selectedAddEvent.id, fieldValues: addFieldValues, eventName: selectedAddEvent.name }),
    })
    if (!res.ok) { toast('Failed to add player', 'error'); setAddLoading(false); return }
    toast('Player added!')
    setShowAddPlayer(false)
    setSelectedAddEvent(null)
    setAddLoading(false)
    fetchPlayers()
  }

  function exportCSV() {
    const rows = players.map((p, i) => ({
      '#': i + 1,
      ...p.field_values,
      Event: p.event_name,
      'Added By': p.adder_name,
      'Added On': format(new Date(p.created_at), 'MMM d, yyyy'),
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Players')
    XLSX.writeFile(wb, `players-${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
    fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'EXPORT', targetType: 'players', details: 'Exported players list' }),
    })
    toast('Players exported!')
  }

  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <div className="col" style={{ gap: 18 }}>
        {/* Controls */}
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="bb-search" style={{ flex: 1, minWidth: 200 }}>
            <Icon name="search" size={16} />
            <input
              placeholder="Search by name, email, or IGN…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            value={eventFilter}
            onChange={e => setEventFilter(e.target.value)}
            style={{ width: 240 }}
          >
            <option value="all">All Events</option>
            {events.map(ev => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>
          {isSuperAdmin && (
            <button className="btn ghost" onClick={exportCSV}>
              <Icon name="download" size={14} /> Export CSV
            </button>
          )}
          <button className="btn primary" onClick={() => setShowSelectEvent(true)}>
            <Icon name="plus" size={14} /> Add Player
          </button>
        </div>

        {/* Table */}
        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>#</th>
                <SortTh label="Full Name" k="fullName" />
                <th className="hide-mobile">Email</th>
                <SortTh label="IGN" k="ign" />
                <SortTh label="Event" k="event" />
                <th className="hide-mobile">Added By</th>
                <SortTh label="Added On" k="addedOn" />
                <th style={{ width: 80 }}></th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={8} cols={8} />
            ) : (
              <tbody>
                {players.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-3)', padding: '40px 0' }}>
                      {search || eventFilter !== 'all' ? 'No players match your filters.' : 'No players yet.'}
                    </td>
                  </tr>
                ) : players.map((p, i) => (
                  <tr key={p.id}>
                    <td className="muted mono">{String((page - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}</td>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <div className={`avatar ${getAvatarColor(String(p.field_values['Full Name'] ?? ''))}`} style={{ width: 28, height: 28, fontSize: 11 }}>
                          {getInitials(String(p.field_values['Full Name'] ?? 'P'))}
                        </div>
                        <span>{String(p.field_values['Full Name'] ?? '—')}</span>
                      </div>
                    </td>
                    <td className="muted hide-mobile">{String(p.field_values['Email'] ?? '—')}</td>
                    <td><span className="mono" style={{ color: 'var(--coral)' }}>{String(p.field_values['IGN'] ?? '—')}</span></td>
                    <td>
                      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{p.event_name}</span>
                    </td>
                    <td className="muted hide-mobile">{p.adder_name}</td>
                    <td className="muted">{format(new Date(p.created_at), 'MMM d, yyyy')}</td>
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
      </div>

      {/* Right panel */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Player Summary</h3></div>
          <div className="col" style={{ gap: 10 }}>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
              <span className="muted">Total Players</span>
              <b>{statsTotal}</b>
            </div>
            <div className="divider" />
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-3)', marginBottom: 4 }}>BY EVENT</div>
            {events.map(ev => (
              <div key={ev.id} className="row" style={{ gap: 8, fontSize: 13 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: ev.banner_color, flexShrink: 0, display: 'inline-block' }} />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, color: 'var(--text-2)' }}>{ev.name}</span>
                <b>{perEventCounts[ev.id] ?? 0}</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Select Event modal */}
      <Modal
        open={showSelectEvent}
        onClose={() => setShowSelectEvent(false)}
        title="Select Event"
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
              {ev.name}
            </button>
          ))}
        </div>
      </Modal>

      {/* Add Player Slide-over */}
      <SlideOver
        open={showAddPlayer}
        onClose={() => setShowAddPlayer(false)}
        title={`Add Player — ${selectedAddEvent?.name ?? ''}`}
        footer={
          <>
            <button className="btn ghost" onClick={() => setShowAddPlayer(false)}>Cancel</button>
            <button className="btn primary" onClick={handleAdd} disabled={addLoading || addFieldsLoading || addFieldDefs.length === 0}>
              {addLoading ? 'Adding…' : 'Add Player'}
            </button>
          </>
        }
      >
        <div className="col" style={{ gap: 14 }}>
          {addFieldsLoading && (
            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading fields…</div>
          )}
          {!addFieldsLoading && addFieldsError && (
            <div style={{ color: 'var(--coral)', fontSize: 13 }}>{addFieldsError}</div>
          )}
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
            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No player fields available for this event.</div>
          )}
        </div>
      </SlideOver>

      {/* Edit Player Slide-over */}
      <SlideOver
        open={!!editPlayer}
        onClose={() => setEditPlayer(null)}
        title="Edit Player"
        footer={
          <>
            <button className="btn ghost" onClick={() => setEditPlayer(null)}>Cancel</button>
            <button className="btn primary" onClick={handleEdit} disabled={editSaving}>{editSaving ? 'Saving…' : 'Save Changes'}</button>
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

      {/* Delete confirm */}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Player"
        message={`Are you sure you want to delete this player? Their scores will also be deleted.`}
        confirmLabel="Delete Player"
        danger
        loading={deleteSaving}
      />
    </div>
  )
}
