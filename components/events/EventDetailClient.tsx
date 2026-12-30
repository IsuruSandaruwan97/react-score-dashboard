'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/icons'
import { Badge } from '@/components/ui/badge'
import { Toggle } from '@/components/ui/toggle'
import { Modal, ConfirmModal } from '@/components/ui/modal'
import { SlideOver } from '@/components/ui/slideover'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'

interface Criterion { id: string; name: string; max_score: number | null; order_index: number }
interface Round { id: string; name: string; order_index: number; is_enabled: boolean; scoring_criteria: Criterion[] }
interface EventData {
  id: string
  name: string
  description: string | null
  banner_color: string
  is_enabled: boolean
  external_api_enabled: boolean
  external_api_ign_field: string
  external_api_round_id: string | null
  external_api_criterion_id: string | null
  created_at: string
  created_by: string
  creator: { name: string } | null
  rounds: Round[]
  players: { count: number }[]
}
interface Admin { id: string; role: string; name: string }
interface PlayerRow { id: string; field_values: Record<string, string | number>; added_by: string; adder_name?: string; created_at: string }
interface FieldDef { id: string; field_name: string; field_type: string; is_required: boolean; is_primary: boolean; show_in_table: boolean; order_index: number }

const PAGE_SIZE = 20

export function EventDetailClient({
  event: initialEvent,
  admin,
  initialFieldDefs,
  initialStats: initialStatsProp,
}: {
  event: EventData
  admin: Admin
  initialFieldDefs?: FieldDef[]
  initialStats?: { highestScore: number; avgScore: number } | null
}) {
  const router = useRouter()
  const { toast } = useToast()
  const isSuperAdmin = admin.role === 'super_admin'

  const [event, setEvent] = useState(initialEvent)
  const [tab, setTab] = useState<'overview' | 'rounds' | 'players' | 'scores'>('overview')

  // Skip client-side fetches for data already provided by the server
  const skipFieldDefsFetch = useRef(initialFieldDefs !== undefined)
  const skipStatsFetch = useRef(initialStatsProp !== undefined)

  // Players tab state
  const [players, setPlayers] = useState<PlayerRow[]>([])
  const [playerTotal, setPlayerTotal] = useState(0)
  const [playerPage, setPlayerPage] = useState(1)
  const [playerSearch, setPlayerSearch] = useState('')
  const [playersLoading, setPlayersLoading] = useState(false)
  const [fieldDefs, setFieldDefs] = useState<FieldDef[]>(initialFieldDefs ?? [])
  const [showAddPlayer, setShowAddPlayer] = useState(false)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<PlayerRow | null>(null)
  const [showDeleteEvent, setShowDeleteEvent] = useState(false)
  const [deletingEvent, setDeletingEvent] = useState(false)
  const [addFieldValues, setAddFieldValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const f of initialFieldDefs ?? []) init[f.field_name] = ''
    return init
  })
  const [addErrors, setAddErrors] = useState<Record<string, string>>({})
  const [addLoading, setAddLoading] = useState(false)
  const [bulkFile, setBulkFile] = useState<File | null>(null)
  const [bulkLoading, setBulkLoading] = useState(false)
  const [editPlayer, setEditPlayer] = useState<PlayerRow | null>(null)
  const [editFieldValues, setEditFieldValues] = useState<Record<string, string>>({})

  // External API config state
  const [apiEnabled, setApiEnabled] = useState(initialEvent.external_api_enabled ?? false)
  const [apiIgnField, setApiIgnField] = useState(initialEvent.external_api_ign_field ?? 'Display Name')
  const [apiRoundId, setApiRoundId] = useState<string>(initialEvent.external_api_round_id ?? '')
  const [apiCriterionId, setApiCriterionId] = useState<string>(initialEvent.external_api_criterion_id ?? '')
  const [apiSaving, setApiSaving] = useState(false)

  // Rounds tab state
  const [expandedRound, setExpandedRound] = useState<string | null>(null)
  const [editCriteriaRound, setEditCriteriaRound] = useState<Round | null>(null)
  const [editCriteria, setEditCriteria] = useState<Array<{ id?: string; name: string; max_score: string }>>([])
  const [criteriaLoading, setCriteriaLoading] = useState(false)

  // Stats — initialized from server prop if provided
  const [eventStats, setEventStats] = useState<{ highestScore: number; avgScore: number } | null>(
    initialStatsProp !== undefined ? initialStatsProp : null
  )

  const rounds = event.rounds.sort((a, b) => a.order_index - b.order_index)
  const totalPlayers = event.players?.[0]?.count ?? 0

  // Fetch field definitions (skipped when provided by server)
  useEffect(() => {
    if (skipFieldDefsFetch.current) return
    fetch(`/api/events/${event.id}/player-fields`, { cache: 'no-store' })
      .then(async res => {
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? 'Failed to load participant fields')
        const defs = (json.fields ?? []) as FieldDef[]
        setFieldDefs(defs)
        const init: Record<string, string> = {}
        for (const f of defs) init[f.field_name] = ''
        setAddFieldValues(init)
      })
      .catch(err => {
        toast(err instanceof Error ? err.message : 'Failed to load participant fields', 'error')
        setFieldDefs([])
      })
  }, [event.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch players
  const fetchPlayers = useCallback(async () => {
    setPlayersLoading(true)
    try {
      const q = new URLSearchParams({
        page: String(playerPage),
        pageSize: String(PAGE_SIZE),
        eventId: event.id,
      })
      if (playerSearch.trim()) q.set('search', playerSearch.trim())

      const res = await fetch(`/api/players?${q.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load participants')

      setPlayers((json.players ?? []) as PlayerRow[])
      setPlayerTotal((json.total ?? 0) as number)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load participants', 'error')
      setPlayers([])
      setPlayerTotal(0)
    } finally {
      setPlayersLoading(false)
    }
  }, [event.id, playerPage, playerSearch, toast])

  useEffect(() => {
    if (tab === 'players') fetchPlayers()
  }, [tab, fetchPlayers])

  useEffect(() => { setPlayerPage(1) }, [playerSearch])

  // Fetch event stats (skipped when provided by server)
  useEffect(() => {
    if (skipStatsFetch.current) return
    fetch(`/api/events/${event.id}/stats`)
      .then(r => r.json())
      .then(({ stats }) => {
        if (stats) setEventStats(stats)
      })
      .catch(() => {})
  }, [event.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleEvent() {
    const newVal = !event.is_enabled
    const res = await fetch(`/api/events/${event.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_enabled: newVal, name: event.name }),
    })
    if (!res.ok) { toast('Failed to update event', 'error'); return }
    setEvent(prev => ({ ...prev, is_enabled: newVal }))
    toast(`Event ${newVal ? 'enabled' : 'disabled'}`)
  }

  async function toggleRound(round: Round) {
    const newVal = !round.is_enabled
    const res = await fetch(`/api/rounds/${round.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_enabled: newVal, name: round.name, eventName: event.name }),
    })
    if (!res.ok) { toast('Failed to update round', 'error'); return }
    setEvent(prev => ({
      ...prev,
      rounds: prev.rounds.map(r => r.id === round.id ? { ...r, is_enabled: newVal } : r),
    }))
    toast(`Round ${newVal ? 'enabled' : 'disabled'}`)
  }

  async function handleAddPlayer() {
    const errs: Record<string, string> = {}
    for (const f of fieldDefs) {
      if (f.is_required && !addFieldValues[f.field_name]?.trim()) {
        errs[f.field_name] = 'This field is required.'
      }
    }
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return }

    setAddLoading(true)
    const res = await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: event.id, fieldValues: addFieldValues, eventName: event.name }),
    })
    if (!res.ok) { toast('Failed to add participant', 'error'); setAddLoading(false); return }

    toast('Participant added!')
    setShowAddPlayer(false)
    setAddFieldValues(Object.fromEntries(fieldDefs.map(f => [f.field_name, ''])))
    setAddErrors({})
    setAddLoading(false)
    fetchPlayers()
  }

  async function handleEditPlayer() {
    if (!editPlayer) return
    const res = await fetch(`/api/players/${editPlayer.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fieldValues: editFieldValues, eventName: event.name }),
    })
    if (!res.ok) { toast('Failed to update participant', 'error'); return }
    toast('Participant updated!')
    setEditPlayer(null)
    fetchPlayers()
  }

  async function handleDeletePlayer() {
    if (!deleteTarget) return
    const res = await fetch(`/api/players/${deleteTarget.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventName: event.name }),
    })
    if (!res.ok) { toast('Failed to delete participant', 'error'); return }
    toast('Participant deleted')
    setDeleteTarget(null)
    fetchPlayers()
  }

  async function handleDeleteEvent() {
    setDeletingEvent(true)
    const res = await fetch(`/api/events/${event.id}`, { method: 'DELETE' })
    setDeletingEvent(false)
    if (!res.ok) { toast('Failed to delete event', 'error'); return }
    toast('Event deleted')
    router.push('/events')
  }

  async function handleBulkUpload() {
    if (!bulkFile) return
    setBulkLoading(true)
    try {
      const data = await bulkFile.arrayBuffer()
      const wb = XLSX.read(data)
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws)

      const players = rows.map(row => {
        const fieldValues: Record<string, string | number> = {}
        for (const fd of fieldDefs) {
          const val = row[fd.field_name] ?? ''
          fieldValues[fd.field_name] = fd.field_type === 'number' ? (Number(val) || 0) : String(val)
        }
        return { fieldValues }
      })

      const res = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ players, eventId: event.id, eventName: event.name }),
      })
      const { count = 0 } = res.ok ? await res.json() : {}

      toast(`${count} participants uploaded!`)
      setShowBulkUpload(false)
      setBulkFile(null)
      fetchPlayers()
    } catch {
      toast('Failed to parse Excel file', 'error')
    } finally {
      setBulkLoading(false)
    }
  }

  function downloadTemplate() {
    const headers = fieldDefs.map(f => f.field_name)
    const ws = XLSX.utils.aoa_to_sheet([headers, headers.map(() => '')])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Participants')
    XLSX.writeFile(wb, `${event.name.replace(/\s+/g, '_')}_players_template.xlsx`)
  }

  function openEditCriteria(round: Round) {
    setEditCriteriaRound(round)
    setEditCriteria(round.scoring_criteria.map(c => ({
      id: c.id,
      name: c.name,
      max_score: c.max_score?.toString() ?? '',
    })))
  }

  async function handleSaveCriteria() {
    if (!editCriteriaRound) return
    setCriteriaLoading(true)

    try {
      const res = await fetch('/api/scoring-criteria', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roundId: editCriteriaRound.id,
          criteria: editCriteria,
          roundName: editCriteriaRound.name,
          eventName: event.name,
        }),
      })
      if (!res.ok) throw new Error('Failed to save criteria')
      const { criteria: updatedCriteria } = await res.json()

      setEvent(prev => ({
        ...prev,
        rounds: prev.rounds.map(r =>
          r.id === editCriteriaRound.id
            ? { ...r, scoring_criteria: updatedCriteria ?? [] }
            : r
        ),
      }))

      toast('Criteria saved!')
      setEditCriteriaRound(null)
    } catch {
      toast('Failed to save criteria', 'error')
    } finally {
      setCriteriaLoading(false)
    }
  }

  async function saveApiConfig() {
    setApiSaving(true)
    try {
      const res = await fetch(`/api/events/${event.id}/external-api`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          external_api_enabled: apiEnabled,
          external_api_ign_field: apiIgnField,
          external_api_round_id: apiRoundId || null,
          external_api_criterion_id: apiCriterionId || null,
        }),
      })
      if (!res.ok) throw new Error('Failed to save')
      toast('Voting API config saved!')
    } catch {
      toast('Failed to save API config', 'error')
    } finally {
      setApiSaving(false)
    }
  }

  async function exportScores() {
    // Fetch all players + all round scores in parallel via service-client API routes
    const [playersRes, ...scoreResults] = await Promise.all([
      fetch(`/api/players?eventId=${event.id}&pageSize=10000&page=1`).then(r => r.json()),
      ...rounds.map(r => fetch(`/api/scores?roundId=${r.id}`).then(res => res.json())),
    ])

    const allPlayers: Array<{ id: string; field_values: Record<string, string | number> }> =
      playersRes.players ?? []

    const scoresMap: Record<string, Record<string, number | null>> = {}
    for (const { scores } of scoreResults) {
      for (const [key, val] of Object.entries(scores ?? {})) {
        const [playerId, criterionId] = key.split(':')
        if (!scoresMap[playerId]) scoresMap[playerId] = {}
        scoresMap[playerId][criterionId] = val as number | null
      }
    }

    const rows = allPlayers.map(p => {
      const row: Record<string, string | number | null> = { ...p.field_values as Record<string, string | number | null> }
      for (const r of rounds) {
        for (const c of r.scoring_criteria) {
          row[`${r.name} — ${c.name}`] = scoresMap[p.id]?.[c.id] ?? null
        }
      }
      return row
    })

    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Scores')
    XLSX.writeFile(wb, `${event.name.replace(/\s+/g, '_')}_scores.xlsx`)

    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'EXPORT',
        targetType: 'event',
        targetId: event.id,
        details: `Exported scores for event: ${event.name}`,
      }),
    })
    toast('Scores exported!')
  }

  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <div className="col" style={{ gap: 18 }}>
        {/* Event header card */}
        <div className="bb-card flush" style={{ overflow: 'hidden' }}>
          <div style={{
            height: 120,
            background: event.banner_color,
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
            <div style={{ position: 'absolute', width: 64, height: 64, top: 22, right: 80, background: 'linear-gradient(135deg, #2d1518, #41201f)', borderRadius: 10, transform: 'rotate(-10deg)', boxShadow: '0 6px 14px -4px rgba(0,0,0,0.35), inset 0 -5px 0 rgba(0,0,0,0.18)' }} />
            <div style={{ position: 'absolute', width: 48, height: 48, top: 50, right: 30, background: 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.7))', borderRadius: 10, transform: 'rotate(15deg)', boxShadow: '0 6px 14px -4px rgba(0,0,0,0.35), inset 0 -5px 0 rgba(0,0,0,0.18)' }} />
            <Link href="/events" className="btn ghost sm" style={{ position: 'absolute', top: 16, left: 16, background: 'rgba(0,0,0,0.3)', color: 'white', borderColor: 'transparent' }}>
              <Icon name="chevL" size={12} /> Events
            </Link>
          </div>

          <div style={{ padding: '20px 24px 22px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ minWidth: 0 }}>
                <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800, lineHeight: 1.15 }}>{event.name}</h2>
                {event.description && (
                  <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--text-3)', maxWidth: 560 }}>{event.description}</p>
                )}
                <div className="row" style={{ gap: 18, fontSize: 12, color: 'var(--text-3)', flexWrap: 'wrap' }}>
                  <span><Icon name="calendar" size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Created {format(new Date(event.created_at), 'MMM d, yyyy')}</span>
                  {event.creator && <span><Icon name="admins" size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> By {event.creator.name}</span>}
                  <span><Icon name="scores" size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> {rounds.length} rounds</span>
                  <span><Icon name="players" size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> {totalPlayers} participants</span>
                </div>
              </div>
              <div className="col" style={{ gap: 10, alignItems: 'flex-end' }}>
                <Badge variant={event.is_enabled ? 'active' : 'disabled'} style={{ fontSize: 12, padding: '5px 12px' }}>
                  {event.is_enabled ? 'Active' : 'Disabled'}
                </Badge>
                {isSuperAdmin && (
                  <div className="row" style={{ gap: 8 }}>
                    <Link href={`/events/${event.id}/edit`} className="btn ghost sm">
                      <Icon name="edit" size={12} /> Edit Event
                    </Link>
                    <button
                      className={`btn sm ${event.is_enabled ? 'danger' : 'voxel'}`}
                      onClick={toggleEvent}
                    >
                      {event.is_enabled
                        ? <><Icon name="lock" size={12} /> Disable</>
                        : <><Icon name="unlock" size={12} /> Enable</>}
                    </button>
                    <button className="btn danger sm" onClick={() => setShowDeleteEvent(true)}>
                      <Icon name="trash" size={12} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bb-card">
          <div className="tabs">
            {(['overview', 'rounds', 'players', 'scores'] as const).map(t => (
              <div
                key={t}
                className={`tab ${tab === t ? 'active' : ''}`}
                onClick={() => setTab(t)}
              >
                {t === 'players' ? 'Participants' : t.charAt(0).toUpperCase() + t.slice(1)}
                {t === 'players' && (
                  <span className="badge" style={{ marginLeft: 8, padding: '1px 7px', fontSize: 10 }}>{totalPlayers}</span>
                )}
                {t === 'rounds' && (
                  <span className="badge" style={{ marginLeft: 8, padding: '1px 7px', fontSize: 10 }}>{rounds.length}</span>
                )}
              </div>
            ))}
          </div>

          {/* Overview Tab */}
          {tab === 'overview' && (
            <div className="col" style={{ gap: 18 }}>
              <div>
                <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Rounds</h4>
                <div className="col" style={{ gap: 8 }}>
                  {rounds.length === 0 ? (
                    <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No rounds configured.</div>
                  ) : rounds.map((r, i) => (
                    <div key={r.id} className="row" style={{ gap: 14, padding: '12px 14px', background: 'var(--surface-soft)', borderRadius: 12 }}>
                      <span style={{ width: 26, height: 26, borderRadius: 7, background: event.banner_color, color: 'white', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{r.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 1 }}>
                          {r.scoring_criteria.length} criteria · max {r.scoring_criteria.reduce((s, c) => s + (c.max_score ?? 0), 0)} pts
                        </div>
                      </div>
                      <Badge variant={r.is_enabled ? 'active' : 'disabled'}>{r.is_enabled ? 'Active' : 'Locked'}</Badge>
                      {isSuperAdmin && (
                        <Toggle checked={r.is_enabled} onChange={() => toggleRound(r)} />
                      )}
                      <Link href={`/events/${event.id}?tab=scores`} className="link" style={{ fontSize: 12, color: 'var(--coral)' }}>
                        View Scores
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              <div className="divider" />

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 18 }}>
                <div>
                  <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Event Stats</h4>
                  <div className="col" style={{ gap: 8 }}>
                    {[
                      { label: 'Total Participants', value: totalPlayers },
                      { label: 'Total Rounds', value: rounds.length },
                      { label: 'Active Rounds', value: rounds.filter(r => r.is_enabled).length },
                      { label: 'Highest Score', value: eventStats?.highestScore ?? '—' },
                      { label: 'Average Score', value: eventStats?.avgScore ?? '—' },
                    ].map(s => (
                      <div key={s.label} className="row" style={{ padding: '10px 14px', background: 'var(--surface-soft)', borderRadius: 10, justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{s.label}</span>
                        <b style={{ fontSize: 14 }}>{s.value}</b>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Field Configuration</h4>
                  <div className="col" style={{ gap: 6 }}>
                    {fieldDefs.length === 0 ? (
                      <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No custom fields.</div>
                    ) : fieldDefs.map(f => (
                      <div key={f.id} className="row" style={{ padding: '8px 12px', background: 'var(--surface-soft)', borderRadius: 8, justifyContent: 'space-between', fontSize: 13 }}>
                        <span>{f.field_name}</span>
                        <span style={{ color: 'var(--text-3)', fontSize: 11 }}>{f.field_type}{f.is_required ? ' · required' : ''}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {isSuperAdmin && (() => {
                const selectedRound = rounds.find(r => r.id === apiRoundId) ?? null
                const selectedCriterion = selectedRound?.scoring_criteria.find(c => c.id === apiCriterionId) ?? null
                const examplePayload = {
                  event_id: event.id,
                  votes: {
                    [`<${apiIgnField} value>`]: 5,
                    [`<${apiIgnField} value>`]: 3,
                  },
                }
                return (
                  <>
                    <div className="divider" />
                    <div>
                      <h4 style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Voting API</h4>
                      <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--text-3)' }}>
                        Allow an external system to push vote counts per participant. Score = vote count × criterion max score.
                      </p>
                      <div className="col" style={{ gap: 14 }}>

                        <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                          <Toggle checked={apiEnabled} onChange={() => setApiEnabled(v => !v)} />
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{apiEnabled ? 'Enabled' : 'Disabled'}</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                          <div>
                            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6, display: 'block' }}>
                              Participant identifier field
                            </label>
                            <select className="input" value={apiIgnField} onChange={e => setApiIgnField(e.target.value)}>
                              {fieldDefs.map(f => (
                                <option key={f.id} value={f.field_name}>{f.field_name}</option>
                              ))}
                              {fieldDefs.length === 0 && <option value="Display Name">Display Name</option>}
                            </select>
                            <span style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4, display: 'block' }}>
                              Field used to look up participants
                            </span>
                          </div>

                          <div>
                            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6, display: 'block' }}>
                              Round
                            </label>
                            <select
                              className="input"
                              value={apiRoundId}
                              onChange={e => { setApiRoundId(e.target.value); setApiCriterionId('') }}
                            >
                              <option value="">— select round —</option>
                              {rounds.map(r => (
                                <option key={r.id} value={r.id}>{r.name}{!r.is_enabled ? ' (locked)' : ''}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6, display: 'block' }}>
                              Scoring criterion
                            </label>
                            <select
                              className="input"
                              value={apiCriterionId}
                              onChange={e => setApiCriterionId(e.target.value)}
                              disabled={!apiRoundId}
                            >
                              <option value="">— select criterion —</option>
                              {(selectedRound?.scoring_criteria ?? []).map(c => (
                                <option key={c.id} value={c.id}>
                                  {c.name}{c.max_score != null ? ` (×${c.max_score} pts/vote)` : ''}
                                </option>
                              ))}
                            </select>
                            {selectedCriterion?.max_score != null && (
                              <span style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4, display: 'block' }}>
                                Each vote = {selectedCriterion.max_score} pts
                              </span>
                            )}
                          </div>
                        </div>

                        {apiEnabled && apiCriterionId && (
                          <div style={{ background: 'var(--surface-soft)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                              Endpoint
                            </div>
                            <code style={{ fontSize: 12, color: 'var(--text-1)', wordBreak: 'break-all' }}>
                              POST {typeof window === 'undefined' ? '' : window.location.origin}/api/external/scores
                            </code>
                            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                              Header: <code style={{ fontSize: 11 }}>X-API-Key: {'<EXTERNAL_API_KEY>'}</code>
                            </div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '10px 0 6px' }}>
                              Example payload
                            </div>
                            <pre style={{ margin: 0, fontSize: 11, color: 'var(--text-2)', lineHeight: 1.6, overflow: 'auto' }}>
                              {JSON.stringify(examplePayload, null, 2)}
                            </pre>
                            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 8 }}>
                              Each call fully replaces the previous vote counts.
                              Score = vote count × {selectedCriterion?.max_score ?? 'max score'}.
                            </div>
                          </div>
                        )}

                        <div>
                          <button className="btn primary" onClick={saveApiConfig} disabled={apiSaving}>
                            {apiSaving ? 'Saving…' : 'Save Voting API Config'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
          )}

          {/* Rounds Tab */}
          {tab === 'rounds' && (
            <div className="col" style={{ gap: 10 }}>
              {rounds.map(r => (
                <div key={r.id} style={{ background: 'var(--surface-soft)', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <div
                    className="row"
                    style={{ padding: '14px 16px', cursor: 'pointer', gap: 12 }}
                    onClick={() => setExpandedRound(expandedRound === r.id ? null : r.id)}
                  >
                    <Icon name={expandedRound === r.id ? 'chevD' : 'chevR'} size={16} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{r.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                        {r.scoring_criteria.length} criteria · max {r.scoring_criteria.reduce((s, c) => s + (c.max_score ?? 0), 0)} pts
                      </div>
                    </div>
                    <Badge variant={r.is_enabled ? 'active' : 'disabled'}>{r.is_enabled ? 'Active' : 'Disabled'}</Badge>
                    {isSuperAdmin && (
                      <Toggle checked={r.is_enabled} onChange={() => toggleRound(r)} />
                    )}
                  </div>
                  {expandedRound === r.id && (
                    <div style={{ padding: '0 16px 16px' }}>
                      <table className="bb-table" style={{ background: 'transparent' }}>
                        <thead>
                          <tr>
                            <th>Criterion Name</th>
                            <th style={{ width: 120 }}>Max Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.scoring_criteria.sort((a, b) => a.order_index - b.order_index).map(c => (
                            <tr key={c.id}>
                              <td>{c.name}</td>
                              <td style={{ color: 'var(--text-3)' }}>{c.max_score ?? '—'}</td>
                            </tr>
                          ))}
                          {r.scoring_criteria.length === 0 && (
                            <tr><td colSpan={2} style={{ color: 'var(--text-3)', textAlign: 'center', padding: 16 }}>No criteria.</td></tr>
                          )}
                        </tbody>
                      </table>
                      {isSuperAdmin && (
                        <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => openEditCriteria(r)}>
                          <Icon name="edit" size={12} /> Edit Criteria
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Players Tab */}
          {tab === 'players' && (
            <div className="col" style={{ gap: 14 }}>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <div className="bb-search" style={{ flex: 1, minWidth: 200 }}>
                  <Icon name="search" size={16} />
                  <input
                    placeholder="Search participants…"
                    value={playerSearch}
                    onChange={e => setPlayerSearch(e.target.value)}
                  />
                </div>
                <button className="btn ghost" onClick={() => setShowBulkUpload(true)}>
                  <Icon name="upload" size={14} /> Bulk Upload
                </button>
                <button className="btn primary" onClick={() => setShowAddPlayer(true)}>
                  <Icon name="plus" size={14} /> Add Participant
                </button>
              </div>

              <div className="bb-card flush">
                <table className="bb-table">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}>#</th>
                      {fieldDefs.filter(f => f.show_in_table).map(f => <th key={f.id}>{f.field_name}</th>)}
                      <th>Added By</th>
                      <th>Added On</th>
                      <th style={{ width: 80 }}></th>
                    </tr>
                  </thead>
                  {playersLoading ? (
                    <TableSkeleton rows={6} cols={fieldDefs.filter(f => f.show_in_table).length + 4} />
                  ) : (
                    <tbody>
                      {players.length === 0 ? (
                        <tr>
                          <td colSpan={fieldDefs.filter(f => f.show_in_table).length + 4} style={{ textAlign: 'center', color: 'var(--text-3)', padding: '40px 0' }}>
                            {playerSearch ? 'No participants match your search.' : 'No participants yet. Add the first one!'}
                          </td>
                        </tr>
                      ) : players.map((p, i) => (
                        <tr key={p.id}>
                          <td className="muted mono">{String((playerPage - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}</td>
                          {fieldDefs.filter(f => f.show_in_table).map(f => (
                            <td key={f.id} style={{ fontSize: 13 }}>
                              {f.is_primary
                                ? <span className="mono" style={{ color: 'var(--coral)' }}>{String(p.field_values[f.field_name] ?? '—')}</span>
                                : String(p.field_values[f.field_name] ?? '—')
                              }
                            </td>
                          ))}
                          <td className="muted">{p.adder_name}</td>
                          <td className="muted">{format(new Date(p.created_at), 'MMM d, yyyy')}</td>
                          <td>
                            <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
                              <button
                                className="btn ghost icon-only"
                                style={{ width: 30, height: 30 }}
                                onClick={() => { setEditPlayer(p); setEditFieldValues(Object.fromEntries(Object.entries(p.field_values).map(([k, v]) => [k, String(v)]))) }}
                              >
                                <Icon name="edit" size={12} />
                              </button>
                              {isSuperAdmin && (
                                <button
                                  className="btn ghost icon-only"
                                  style={{ width: 30, height: 30, color: 'var(--coral)' }}
                                  onClick={() => setDeleteTarget(p)}
                                >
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
              <Pagination page={playerPage} pageSize={PAGE_SIZE} total={playerTotal} onChange={setPlayerPage} />
            </div>
          )}

          {/* Scores Tab */}
          {tab === 'scores' && (
            <ScoreTabContent event={event} rounds={rounds} admin={admin} fieldDefs={fieldDefs} />
          )}
        </div>
      </div>

      {/* Right panel */}
      <div className="col" style={{ gap: 14 }}>
        {isSuperAdmin && (
          <div className="bb-card">
            <div className="card-h"><h3>Admin Actions</h3></div>
            <div className="col" style={{ gap: 8 }}>
              <button
                className={`btn ${event.is_enabled ? 'danger' : 'voxel'}`}
                style={{ width: '100%' }}
                onClick={toggleEvent}
              >
                {event.is_enabled
                  ? <><Icon name="lock" size={14} /> Disable Event</>
                  : <><Icon name="unlock" size={14} /> Enable Event</>}
              </button>
              <button className="btn" style={{ width: '100%' }} onClick={exportScores}>
                <Icon name="download" size={14} /> Export Scores
              </button>
              <Link href={`/events/${event.id}/edit`} className="btn ghost" style={{ width: '100%', textAlign: 'center' }}>
                <Icon name="edit" size={14} /> Edit Event
              </Link>
              <button className="btn danger" style={{ width: '100%' }} onClick={() => setShowDeleteEvent(true)}>
                <Icon name="trash" size={14} /> Delete Event
              </button>
            </div>
          </div>
        )}

        <div className="bb-card">
          <div className="card-h"><h3>Event Stats</h3></div>
          <div className="col" style={{ gap: 12 }}>
            {[
              { label: 'Highest Score', value: eventStats?.highestScore ?? '—', color: 'var(--gold)' },
              { label: 'Average Score', value: eventStats?.avgScore ?? '—', color: 'var(--sky)' },
              { label: 'Active Rounds', value: rounds.filter(r => r.is_enabled).length, color: 'var(--voxel)' },
              { label: 'Total Participants', value: totalPlayers, color: 'var(--coral)' },
            ].map(s => (
              <div key={s.label} className="row" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{s.label}</span>
                <b style={{ fontSize: 15, color: s.color }}>{s.value}</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Player Slide-over */}
      <SlideOver
        open={showAddPlayer}
        onClose={() => setShowAddPlayer(false)}
        title="Add Participant"
        footer={
          <>
            <button className="btn ghost" onClick={() => setShowAddPlayer(false)}>Cancel</button>
            <button className="btn primary" onClick={handleAddPlayer} disabled={addLoading}>
              {addLoading ? 'Adding…' : 'Add Participant'}
            </button>
          </>
        }
      >
        <div className="col" style={{ gap: 14 }}>
          {fieldDefs.map(f => (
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
        </div>
      </SlideOver>

      {/* Edit Player Slide-over */}
      <SlideOver
        open={!!editPlayer}
        onClose={() => setEditPlayer(null)}
        title="Edit Participant"
        footer={
          <>
            <button className="btn ghost" onClick={() => setEditPlayer(null)}>Cancel</button>
            <button className="btn primary" onClick={handleEditPlayer}>Save Changes</button>
          </>
        }
      >
        <div className="col" style={{ gap: 14 }}>
          {fieldDefs.map(f => (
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

      {/* Bulk Upload Modal */}
      <Modal
        open={showBulkUpload}
        onClose={() => setShowBulkUpload(false)}
        title="Bulk Upload Participants"
        footer={
          <>
            <button className="btn ghost" onClick={() => setShowBulkUpload(false)}>Cancel</button>
            <button className="btn primary" onClick={handleBulkUpload} disabled={!bulkFile || bulkLoading}>
              {bulkLoading ? 'Uploading…' : 'Upload'}
            </button>
          </>
        }
      >
        <div className="col" style={{ gap: 14 }}>
          <button className="btn ghost" onClick={downloadTemplate}>
            <Icon name="download" size={14} /> Download Template
          </button>
          <div className="field">
            <label>Upload Excel File</label>
            <input
              className="input"
              type="file"
              accept=".xlsx,.xls"
              onChange={e => setBulkFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', padding: '8px 12px', background: 'var(--surface-soft)', borderRadius: 8 }}>
            Download the template, fill in your participant data, then upload.
          </div>
        </div>
      </Modal>

      {/* Delete Player Confirm */}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeletePlayer}
        title="Delete Participant"
        message={`Are you sure you want to delete this participant? This will permanently remove their scores.`}
        confirmLabel="Delete Participant"
        danger
      />

      {/* Delete Event Confirm */}
      <ConfirmModal
        open={showDeleteEvent}
        onClose={() => setShowDeleteEvent(false)}
        onConfirm={handleDeleteEvent}
        title="Delete Event"
        message={`Are you sure you want to permanently delete "${event.name}"? This will remove all rounds, participants, and scores for this event. This action cannot be undone.`}
        confirmLabel={deletingEvent ? 'Deleting…' : 'Delete Event'}
        danger
      />

      {/* Edit Criteria Modal */}
      <Modal
        open={!!editCriteriaRound}
        onClose={() => setEditCriteriaRound(null)}
        title={`Edit Criteria — ${editCriteriaRound?.name ?? ''}`}
        size="lg"
        footer={
          <>
            <button className="btn ghost" onClick={() => setEditCriteriaRound(null)}>Cancel</button>
            <button className="btn primary" onClick={handleSaveCriteria} disabled={criteriaLoading}>
              {criteriaLoading ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        }
      >
        <div className="col" style={{ gap: 8 }}>
          {editCriteria.map((c, i) => (
            <div key={i} className="row" style={{ gap: 8 }}>
              <input
                className="input"
                style={{ flex: 1 }}
                value={c.name}
                onChange={e => setEditCriteria(prev => prev.map((x, xi) => xi === i ? { ...x, name: e.target.value } : x))}
                placeholder="Criterion Name"
              />
              <input
                className="input"
                type="number"
                style={{ width: 120 }}
                value={c.max_score}
                onChange={e => setEditCriteria(prev => prev.map((x, xi) => xi === i ? { ...x, max_score: e.target.value } : x))}
                placeholder="Max Score"
                min={0}
              />
              <button
                className="btn ghost icon-only"
                style={{ width: 38, height: 38 }}
                onClick={() => setEditCriteria(prev => prev.filter((_, xi) => xi !== i))}
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
          ))}
          <button
            className="btn ghost sm"
            style={{ alignSelf: 'flex-start', marginTop: 4 }}
            onClick={() => setEditCriteria(prev => [...prev, { name: '', max_score: '' }])}
          >
            <Icon name="plus" size={12} /> Add Criterion
          </button>
        </div>
      </Modal>
    </div>
  )
}

// Inline score tab — simple grid view that links to the standalone score entry page
function ScoreTabContent({
  event,
  rounds,
  admin,
  fieldDefs,
}: {
  event: EventData
  rounds: Round[]
  admin: Admin
  fieldDefs: FieldDef[]
}) {
  const [activeRound, setActiveRound] = useState<string>(rounds[0]?.id ?? '')
  const [players, setPlayers] = useState<PlayerRow[]>([])
  const [scores, setScores] = useState<Record<string, number | null>>({})
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const PAGE = 15

  const round = rounds.find(r => r.id === activeRound)

  useEffect(() => {
    if (!activeRound) return
    setLoading(true)

    const q = new URLSearchParams({ eventId: event.id, page: String(page), pageSize: String(PAGE) })
    Promise.all([
      fetch(`/api/players?${q}`).then(r => r.json()),
      fetch(`/api/scores?roundId=${activeRound}`).then(r => r.json()),
    ])
      .then(([playersRes, scoresRes]) => {
        setPlayers(playersRes.players ?? [])
        setTotal(playersRes.total ?? 0)
        setScores(scoresRes.scores ?? {})
      })
      .catch(() => { setPlayers([]); setTotal(0); setScores({}) })
      .finally(() => setLoading(false))
  }, [event.id, activeRound, page])

  const criteria = round?.scoring_criteria.sort((a, b) => a.order_index - b.order_index) ?? []
  const primaryField = fieldDefs.find(f => f.is_primary)?.field_name ?? null

  return (
    <div className="col" style={{ gap: 14 }}>
      {/* Round tabs */}
      <div className="row" style={{ gap: 6, padding: 4, background: 'var(--surface-soft)', borderRadius: 14, overflowX: 'auto' }}>
        {rounds.map((r, i) => (
          <button
            key={r.id}
            onClick={() => { setActiveRound(r.id); setPage(1) }}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 14px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: activeRound === r.id ? 'var(--coral)' : 'transparent',
              color: activeRound === r.id ? 'white' : 'var(--text-3)',
              fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap',
              opacity: r.is_enabled ? 1 : 0.5,
            }}
            disabled={!r.is_enabled}
            title={!r.is_enabled ? 'This round is not enabled' : ''}
          >
            <span style={{ width: 22, height: 22, borderRadius: 6, background: activeRound === r.id ? 'rgba(255,255,255,0.2)' : 'var(--surface-2)', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 800 }}>{i + 1}</span>
            {r.name}
            {!r.is_enabled && <Icon name="lock" size={12} />}
          </button>
        ))}
      </div>

      {!round?.is_enabled ? (
        <div className="bb-card" style={{ textAlign: 'center', padding: 50 }}>
          <Icon name="lock" size={22} style={{ color: 'var(--text-3)', marginBottom: 14 }} />
          <h3 style={{ margin: '0 0 6px' }}>This round is not enabled</h3>
          <p style={{ margin: 0, color: 'var(--text-3)', fontSize: 13 }}>Contact your Super Admin to enable it.</p>
        </div>
      ) : loading ? (
        <div className="bb-card"><Skeleton height={200} /></div>
      ) : (
        <>
          <div className="bb-card flush bb-table-scroll">
            <table className="bb-table">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>Rank</th>
                  <th>Participant</th>
                  {criteria.map(c => (
                    <th key={c.id} style={{ textAlign: 'center' }}>
                      {c.name}<br />
                      <span style={{ fontSize: 9, color: 'var(--text-mute)' }}>/ {c.max_score ?? '∞'}</span>
                    </th>
                  ))}
                  <th style={{ textAlign: 'center', color: 'var(--coral)' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {players
                  .map(p => ({
                    ...p,
                    total: criteria.reduce((s, c) => s + (scores[`${p.id}:${c.id}`] ?? 0), 0),
                  }))
                  .sort((a, b) => b.total - a.total)
                  .map((p, i) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{
                          width: 28, height: 28, borderRadius: 8, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800, margin: '0 auto',
                          background: i === 0 ? 'linear-gradient(135deg,#f5b945,#c98a1c)' : i === 1 ? 'linear-gradient(135deg,#c8c8c8,#999)' : i === 2 ? 'linear-gradient(135deg,#cd7f32,#8b5a1e)' : 'var(--surface-2)',
                          color: i < 3 ? '#2d1518' : 'var(--text-3)',
                        }}>
                          {i + 1}
                        </div>
                      </td>
                      <td>
                        <div className="row" style={{ gap: 10 }}>
                          <div className={`avatar ${getAvatarColor(resolveLabel(p.field_values, primaryField))}`} style={{ width: 30, height: 30, fontSize: 11 }}>
                            {getInitials(resolveLabel(p.field_values, primaryField))}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{resolveLabel(p.field_values, primaryField)}</div>
                          </div>
                        </div>
                      </td>
                      {criteria.map(c => (
                        <td key={c.id} style={{ textAlign: 'center', fontSize: 14, fontWeight: scores[`${p.id}:${c.id}`] != null ? 600 : 400, color: scores[`${p.id}:${c.id}`] != null ? 'var(--text)' : 'var(--text-mute)' }}>
                          {scores[`${p.id}:${c.id}`] ?? '—'}
                        </td>
                      ))}
                      <td style={{ textAlign: 'center', fontSize: 16, fontWeight: 800, color: 'var(--coral)' }}>
                        {p.total}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Pagination page={page} pageSize={PAGE} total={total} onChange={setPage} />
            <Link href={`/events/${event.id}/scores`} className="btn primary sm">
              <Icon name="edit" size={14} /> Enter Scores
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

function resolveLabel(fieldValues: Record<string, string | number>, primaryField: string | null): string {
  if (primaryField && fieldValues[primaryField] != null && String(fieldValues[primaryField]).trim()) {
    return String(fieldValues[primaryField])
  }
  const entries = Object.entries(fieldValues)
  const nameEntry = entries.find(([key]) => /name|ign/i.test(key))
  if (nameEntry && String(nameEntry[1]).trim()) return String(nameEntry[1])
  const fallback = entries[0]
  return fallback ? String(fallback[1]) : '—'
}
