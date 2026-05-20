'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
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
  const [deleteTarget, setDeleteTarget] = useState<PlayerRow | null>(null)

  // Add player state
  const [showSelectEvent, setShowSelectEvent] = useState(false)
  const [selectedAddEvent, setSelectedAddEvent] = useState<EventOption | null>(null)
  const [addFieldDefs, setAddFieldDefs] = useState<FieldDef[]>([])
  const [addFieldValues, setAddFieldValues] = useState<Record<string, string>>({})
  const [addErrors, setAddErrors] = useState<Record<string, string>>({})
  const [addLoading, setAddLoading] = useState(false)
  const [showAddPlayer, setShowAddPlayer] = useState(false)

  const fetchPlayers = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from('players')
      .select('id, field_values, added_by, event_id, created_at', { count: 'exact' })
      .order('created_at', { ascending: sortDir === 'asc' })
      .range(from, to)

    if (eventFilter !== 'all') query = query.eq('event_id', eventFilter)
    if (search) query = query.ilike('field_values::text', `%${search}%`)

    const { data, count } = await query
    const rows = data ?? []

    // Enrich with event names and adder names
    const eventIds = [...new Set(rows.map(p => p.event_id))]
    const adderIds = [...new Set(rows.map(p => p.added_by))]

    const [eventMap, adderMap] = await Promise.all([
      eventIds.length > 0
        ? supabase.from('events').select('id, name').in('id', eventIds).then(({ data }) => Object.fromEntries((data ?? []).map(e => [e.id, e.name])))
        : Promise.resolve({} as Record<string, string>),
      adderIds.length > 0
        ? supabase.from('user').select('id, name').in('id', adderIds).then(({ data }) => Object.fromEntries((data ?? []).map(a => [a.id, a.name])))
        : Promise.resolve({} as Record<string, string>),
    ])

    setPlayers(rows.map(p => ({
      ...p,
      event_name: eventMap[p.event_id] ?? 'Unknown',
      adder_name: adderMap[p.added_by] ?? 'Unknown',
    })))
    setTotal(count ?? 0)
    setLoading(false)
  }, [page, search, eventFilter, sortDir])

  const fetchStats = useCallback(async () => {
    const supabase = createClient()
    const { count } = await supabase.from('players').select('*', { count: 'exact', head: true })
    setStatsTotal(count ?? 0)

    const { data: allPlayers } = await supabase.from('players').select('event_id')
    const counts: Record<string, number> = {}
    for (const p of allPlayers ?? []) {
      counts[p.event_id] = (counts[p.event_id] ?? 0) + 1
    }
    setPerEventCounts(counts)
  }, [])

  useEffect(() => { fetchPlayers() }, [fetchPlayers])
  useEffect(() => { fetchStats() }, [fetchStats])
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
    const supabase = createClient()
    const { data: defs } = await supabase
      .from('player_field_definitions')
      .select('*')
      .eq('event_id', p.event_id)
      .order('order_index')
    setEditFieldDefs(defs ?? [])
    setEditFieldValues(Object.fromEntries(Object.entries(p.field_values).map(([k, v]) => [k, String(v)])))
    setEditPlayer(p)
  }

  async function handleEdit() {
    if (!editPlayer) return
    const supabase = createClient()
    const { error } = await supabase
      .from('players')
      .update({ field_values: editFieldValues })
      .eq('id', editPlayer.id)
    if (error) { toast('Failed to update player', 'error'); return }
    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'UPDATE', targetType: 'player', targetId: editPlayer.id, details: `Updated player in event: ${editPlayer.event_name}` }),
    })
    toast('Player updated!')
    setEditPlayer(null)
    fetchPlayers(); fetchStats()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    const supabase = createClient()
    const { error } = await supabase.from('players').delete().eq('id', deleteTarget.id)
    if (error) { toast('Failed to delete player', 'error'); return }
    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'DELETE', targetType: 'player', targetId: deleteTarget.id, details: `Deleted player from event: ${deleteTarget.event_name}` }),
    })
    toast('Player deleted')
    setDeleteTarget(null)
    fetchPlayers(); fetchStats()
  }

  async function selectEventForAdd(ev: EventOption) {
    const supabase = createClient()
    const { data: defs } = await supabase
      .from('player_field_definitions')
      .select('*')
      .eq('event_id', ev.id)
      .order('order_index')
    setAddFieldDefs(defs ?? [])
    setAddFieldValues(Object.fromEntries((defs ?? []).map(f => [f.field_name, ''])))
    setAddErrors({})
    setSelectedAddEvent(ev)
    setShowSelectEvent(false)
    setShowAddPlayer(true)
  }

  async function handleAdd() {
    if (!selectedAddEvent) return
    const errs: Record<string, string> = {}
    for (const f of addFieldDefs) {
      if (f.is_required && !addFieldValues[f.field_name]?.trim()) {
        errs[f.field_name] = 'This field is required.'
      }
    }
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return }
    setAddLoading(true)
    const supabase = createClient()
    const { error } = await supabase.from('players').insert({
      event_id: selectedAddEvent.id,
      field_values: addFieldValues,
      added_by: admin.id,
    })
    if (error) { toast('Failed to add player', 'error'); setAddLoading(false); return }
    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'CREATE', targetType: 'player', details: `Added player to event: ${selectedAddEvent.name}` }),
    })
    toast('Player added!')
    setShowAddPlayer(false)
    setSelectedAddEvent(null)
    setAddLoading(false)
    fetchPlayers(); fetchStats()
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
            <button className="btn primary" onClick={handleAdd} disabled={addLoading}>
              {addLoading ? 'Adding…' : 'Add Player'}
            </button>
          </>
        }
      >
        <div className="col" style={{ gap: 14 }}>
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
          {addFieldDefs.length === 0 && (
            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading fields…</div>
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
            <button className="btn primary" onClick={handleEdit}>Save Changes</button>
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
      />
    </div>
  )
}
