'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icons'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { useRealtimeScores } from '@/hooks/useRealtimeScores'
import { usePresence } from '@/hooks/usePresence'
import type { LeaderboardEntry, ScorePresenceCursor } from '@/types'

interface Criterion { id: string; name: string; max_score: number | null; order_index: number }
interface Round { id: string; name: string; order_index: number; is_enabled: boolean; scoring_criteria: Criterion[] }
interface EventData { id: string; name: string; banner_color: string; is_enabled: boolean; rounds: Round[] }
interface AdminInfo { id: string; role: string; name: string }
interface PlayerRow { id: string; field_values: Record<string, string | number>; created_at: string }

const PAGE_SIZE = 15

export function ScoreEntryClient({ event, admin, cursorTrackingEnabled, primaryField }: { event: EventData; admin: AdminInfo; cursorTrackingEnabled: boolean; primaryField: string | null }) {
  const { toast } = useToast()
  const rounds = event.rounds.sort((a, b) => a.order_index - b.order_index)
  const firstEnabledRound = rounds.find(r => r.is_enabled)

  const [activeRoundId, setActiveRoundId] = useState<string>(firstEnabledRound?.id ?? rounds[0]?.id ?? '')
  const [players, setPlayers] = useState<PlayerRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sortBy, setSortBy] = useState<'default' | 'score-desc' | 'score-asc' | 'name-asc' | 'name-desc'>('default')
  const [loading, setLoading] = useState(true)
  const [savingState, setSavingState] = useState<'saved' | 'saving'>('saved')
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [editingCell, setEditingCell] = useState<{ playerId: string; criterionId: string } | null>(null)
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const activeRound = rounds.find(r => r.id === activeRoundId)
  const criteria = activeRound?.scoring_criteria.sort((a, b) => a.order_index - b.order_index) ?? []

  const { scores, updateScore, flashingCells, isConnected } = useRealtimeScores({
    eventId: event.id,
    roundId: activeRoundId,
  })

  const { lockedCells, setEditing, clearEditing, remoteCursors, updateCursor, clearCursor } = usePresence({
    eventId: event.id,
    roundId: activeRoundId,
    criterionIds: criteria.map(c => c.id),
    currentAdmin: { id: admin.id, name: admin.name },
    cursorTrackingEnabled,
  })

  // Debounce search input
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const fetchPlayers = useCallback(async () => {
    setLoading(true)
    try {
      const q = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        eventId: event.id,
      })
      if (debouncedSearch) q.set('search', debouncedSearch)
      const res = await fetch(`/api/players?${q.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load players')
      setPlayers((json.players ?? []) as PlayerRow[])
      setTotal((json.total ?? 0) as number)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load players', 'error')
      setPlayers([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [event.id, page, debouncedSearch, toast])

  useEffect(() => { fetchPlayers() }, [fetchPlayers])

  // When switching rounds, abort any in-progress edit so the lock is released
  const prevRoundRef = useRef(activeRoundId)
  useEffect(() => {
    if (prevRoundRef.current === activeRoundId) return
    prevRoundRef.current = activeRoundId
    setPage(1)
    setEditingCell(null)
    clearEditing()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoundId])

  // Fetch leaderboard
  const fetchLeaderboard = useCallback(async () => {
    if (!activeRoundId) return
    const res = await fetch(`/api/leaderboard?roundId=${activeRoundId}`, { cache: 'no-store' })
    if (!res.ok) return
    const json = await res.json()
    setLeaderboard(json.leaderboard ?? [])
  }, [activeRoundId])

  useEffect(() => { fetchLeaderboard() }, [fetchLeaderboard])

  function startEdit(playerId: string, criterionId: string, currentScore: number | null) {
    const cellKey = `${playerId}:${criterionId}`
    if (lockedCells[cellKey]) return
    setEditingCell({ playerId, criterionId })
    setInputValue(currentScore != null ? String(currentScore) : '')
    setEditing(playerId, criterionId)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  async function commitEdit(playerId: string, criterionId: string) {
    const num = parseInt(inputValue)
    const score = isNaN(num) ? null : Math.max(0, num)

    setEditingCell(null)
    clearEditing()

    if (score === null && inputValue.trim() !== '') return

    setSavingState('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)

    const scoreValue = score ?? 0
    await updateScore(playerId, criterionId, scoreValue, admin.id)

    const player = players.find(p => p.id === playerId)
    const playerLabel = player ? resolvePlayerLabel(player.field_values, primaryField) : playerId
    const criterionLabel = criteria.find(c => c.id === criterionId)?.name ?? criterionId

    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'UPDATE',
        targetType: 'score',
        details: `Updated score for player ${playerLabel}, criterion ${criterionLabel}: ${scoreValue}`,
      }),
    })

    saveTimer.current = setTimeout(() => {
      setSavingState('saved')
      fetchLeaderboard()
    }, 800)
  }

  function handleKeyDown(e: React.KeyboardEvent, playerId: string, criterionId: string) {
    if (e.key === 'Enter') commitEdit(playerId, criterionId)
    if (e.key === 'Escape') { setEditingCell(null); clearEditing() }
  }

  // Track cursor across the entire window; broadcast raw viewport coords so
  // RemoteAdminCursors can render them with position:fixed — immune to scroll / layout shifts.
  useEffect(() => {
    const onMove = (e: MouseEvent) => updateCursor(e.clientX, e.clientY)
    const onLeave = () => clearCursor()
    window.addEventListener('mousemove', onMove)
    document.documentElement.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      clearCursor()
    }
  }, [updateCursor, clearCursor])

  // Compute displayed players with optional sort
  const displayedPlayers = [...players]
    .map(p => ({
      ...p,
      total: criteria.reduce((s, c) => s + (scores[`${p.id}:${c.id}`] ?? 0), 0),
    }))
    .sort((a, b) => {
      if (sortBy === 'score-desc') return b.total - a.total
      if (sortBy === 'score-asc') return a.total - b.total
      if (sortBy === 'name-asc') return resolvePlayerLabel(a.field_values, primaryField).localeCompare(resolvePlayerLabel(b.field_values, primaryField))
      if (sortBy === 'name-desc') return resolvePlayerLabel(b.field_values, primaryField).localeCompare(resolvePlayerLabel(a.field_values, primaryField))
      return 0
    })

  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <RemoteAdminCursors cursors={remoteCursors} />
      <div className="col" style={{ gap: 14 }}>
        {/* Header */}
        <div className="row" style={{ gap: 12, alignItems: 'center' }}>
          <Link href={`/events/${event.id}`} style={{ color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 13 }}>
            <Icon name="chevL" size={14} /> Back to event
          </Link>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, flex: 1 }}>{event.name}</h2>
          <span className={`badge ${savingState === 'saved' ? 'active' : 'gold'}`}>
            {savingState === 'saved'
              ? <><Icon name="check" size={11} /> All changes saved</>
              : <><Icon name="refresh" size={11} /> Saving…</>}
          </span>
          {!isConnected && (
            <span className="badge live">
              <span className="pulse" /> Reconnecting…
            </span>
          )}
        </div>

        {/* Round tabs */}
        <div className="row" style={{ gap: 6, padding: 4, background: 'var(--surface-soft)', borderRadius: 14, overflowX: 'auto', flexShrink: 0 }}>
          {rounds.map((r, i) => (
            <button
              key={r.id}
              onClick={() => setActiveRoundId(r.id)}
              title={!r.is_enabled ? 'View only — round is not enabled' : ''}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '8px 14px', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: activeRoundId === r.id ? 'var(--coral)' : 'transparent',
                color: activeRoundId === r.id ? 'white' : r.is_enabled ? 'var(--text-2)' : 'var(--text-mute)',
                fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap',
                opacity: r.is_enabled ? 1 : 0.6,
                fontFamily: 'inherit',
              }}
            >
              <span style={{ width: 22, height: 22, borderRadius: 6, background: activeRoundId === r.id ? 'rgba(255,255,255,0.2)' : 'var(--surface-2)', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 800 }}>{i + 1}</span>
              {r.name}
              {!r.is_enabled && <Icon name="lock" size={12} />}
            </button>
          ))}
        </div>

        {/* Score grid */}
        {(() => {
          const isReadOnly = !activeRound?.is_enabled
          return (
          <>
            {/* Search + sort toolbar */}
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <div className="input-with-icon" style={{ flex: 1, minWidth: 180 }}>
                <Icon name="search" size={15} />
                <input
                  className="input"
                  type="text"
                  placeholder="Search players…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select
                width={180}
                value={sortBy}
                onChange={v => setSortBy(v as typeof sortBy)}
                options={[
                  { value: 'default', label: 'Sort: Default order' },
                  { value: 'score-desc', label: 'Score: High → Low' },
                  { value: 'score-asc', label: 'Score: Low → High' },
                  { value: 'name-asc', label: 'Name: A → Z' },
                  { value: 'name-desc', label: 'Name: Z → A' },
                ]}
              />
              {isReadOnly && (
                <span className="badge" style={{ alignSelf: 'center', background: 'var(--surface-2)', color: 'var(--text-3)', gap: 5 }}>
                  <Icon name="lock" size={11} /> View only
                </span>
              )}
            </div>
            {loading ? (
              <div className="bb-card"><Skeleton height={300} /></div>
            ) : players.length === 0 ? (
              <div className="bb-card" style={{ textAlign: 'center', padding: 50 }}>
                <Icon name="players" size={28} style={{ color: 'var(--text-3)', marginBottom: 12 }} />
                <h3 style={{ margin: '0 0 6px' }}>{debouncedSearch ? 'No results' : 'No players yet'}</h3>
                <p style={{ margin: 0, color: 'var(--text-3)', fontSize: 13 }}>
                  {debouncedSearch ? 'Try a different search term.' : 'Add players from the event detail page.'}
                </p>
              </div>
            ) : (
              <>
            <div className="bb-card flush bb-table-scroll">
              <table className="bb-table" style={{ tableLayout: 'fixed', minWidth: 600 }}>
                <colgroup>
                  <col style={{ width: 60 }} />
                  <col style={{ width: 160 }} />
                  {criteria.map(c => <col key={c.id} />)}
                  <col style={{ width: 80 }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>{sortBy === 'score-desc' ? 'Rank' : '#'}</th>
                    <th>Player</th>
                    {criteria.map(c => (
                      <th key={c.id} style={{ textAlign: 'center' }}>
                        {c.name}<br />
                        <span style={{ fontSize: 9, color: 'var(--text-mute)', fontWeight: 400 }}>/ {c.max_score ?? '∞'}</span>
                      </th>
                    ))}
                    <th style={{ textAlign: 'center', color: 'var(--coral)' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedPlayers.map((p, i) => {
                    const showMedal = sortBy === 'score-desc'
                    return (
                    <tr key={p.id}>
                      <td>
                        <div style={{
                          width: 28, height: 28, borderRadius: 8, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800, margin: '0 auto',
                          background: showMedal && i === 0 ? 'linear-gradient(135deg,#f5b945,#c98a1c)' : showMedal && i === 1 ? 'linear-gradient(135deg,#c8c8c8,#999)' : showMedal && i === 2 ? 'linear-gradient(135deg,#cd7f32,#8b5a1e)' : 'var(--surface-2)',
                          color: showMedal && i < 3 ? '#2d1518' : 'var(--text-3)',
                        }}>
                          {i + 1}
                        </div>
                      </td>
                      <td>
                        <div className="row" style={{ gap: 8 }}>
                          <div className={`avatar ${getAvatarColor(resolvePlayerLabel(p.field_values, primaryField))}`} style={{ width: 28, height: 28, fontSize: 10, flexShrink: 0 }}>
                            {getInitials(resolvePlayerLabel(p.field_values, primaryField))}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {resolvePlayerLabel(p.field_values, primaryField)}
                            </div>
                          </div>
                        </div>
                      </td>
                      {criteria.map(c => {
                        const cellKey = `${p.id}:${c.id}`
                        const locked = lockedCells[cellKey]
                        const isEditing = editingCell?.playerId === p.id && editingCell?.criterionId === c.id
                        const flashing = flashingCells.has(cellKey)
                        const score = scores[cellKey]

                        return (
                          <td
                            key={c.id}
                            style={{ textAlign: 'center', padding: 6 }}
                            className={flashing ? 'cell-flash' : ''}
                          >
                            {locked ? (
                              <div
                                title={`Locked by ${locked}`}
                                style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  padding: '4px 8px', borderRadius: 6,
                                  background: 'var(--surface-soft)', cursor: 'not-allowed',
                                  fontSize: 11, color: 'var(--text-3)',
                                }}
                              >
                                <Icon name="lock" size={10} /> {locked.split(' ')[0]}
                              </div>
                            ) : isEditing ? (
                              <input
                                ref={inputRef}
                                type="number"
                                value={inputValue}
                                onChange={e => setInputValue(e.target.value)}
                                onBlur={() => commitEdit(p.id, c.id)}
                                onKeyDown={e => handleKeyDown(e, p.id, c.id)}
                                style={{
                                  width: '100%', maxWidth: 80,
                                  background: 'var(--surface)', border: '2px solid var(--coral)',
                                  borderRadius: 8, padding: '4px 8px', textAlign: 'center',
                                  color: 'var(--text)', fontSize: 14, fontWeight: 600,
                                  outline: 'none',
                                }}
                                min={0}
                                max={c.max_score ?? undefined}
                              />
                            ) : (
                              <div
                                onClick={isReadOnly ? undefined : () => startEdit(p.id, c.id, score ?? null)}
                                style={{
                                  padding: '5px 10px', borderRadius: 8,
                                  cursor: isReadOnly ? 'default' : 'pointer',
                                  background: score != null ? 'var(--surface-soft)' : 'transparent',
                                  fontSize: 14, fontWeight: score != null ? 600 : 400,
                                  color: score != null ? 'var(--text)' : 'var(--text-mute)',
                                  minWidth: 40, display: 'inline-block',
                                  transition: 'background 0.15s',
                                }}
                                title={isReadOnly ? undefined : 'Click to edit'}
                              >
                                {score ?? '—'}
                              </div>
                            )}
                          </td>
                        )
                      })}
                      <td style={{ textAlign: 'center', fontSize: 16, fontWeight: 800, color: 'var(--coral)' }}>
                        {p.total}
                      </td>
                    </tr>
                  )})}

                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
              </>
            )}
          </>
          )
        })()}
      </div>

      {/* Right panel — live leaderboard */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Live Leaderboard</h3></div>
          {leaderboard.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No scores yet.</div>
          ) : (
            <div className="col" style={{ gap: 8 }}>
              {leaderboard.map((entry, i) => (
                <div key={entry.player_id} className="row" style={{ gap: 10, padding: '8px 12px', background: 'var(--surface-soft)', borderRadius: 10 }}>
                  <span style={{
                    width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center',
                    fontSize: 11, fontWeight: 800, flexShrink: 0,
                    background: i === 0 ? 'var(--gold)' : i === 1 ? '#c8c8c8' : i === 2 ? '#cd7f32' : 'var(--surface-2)',
                    color: i < 3 ? '#2d1518' : 'var(--text-3)',
                  }}>
                    {i + 1}
                  </span>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{entry.ign}</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--coral)' }}>{entry.total_score}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bb-card">
          <div className="card-h"><h3>Score Entry Tips</h3></div>
          <div className="col" style={{ gap: 8, fontSize: 12, color: 'var(--text-3)' }}>
            <div className="row" style={{ gap: 6 }}>
              <Icon name="info" size={13} />
              <span>Click any cell to edit</span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <Icon name="check" size={13} />
              <span>Press Enter or click away to save</span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <Icon name="lock" size={13} />
              <span>Locked cells are being edited by another admin</span>
            </div>
            <div className="row" style={{ gap: 6, color: 'var(--voxel)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--voxel)', flexShrink: 0 }} />
              <span>Green flash = score updated in real time</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function resolvePlayerLabel(fieldValues: Record<string, string | number>, primaryField: string | null): string {
  // Use the configured primary field first
  if (primaryField && fieldValues[primaryField] != null && String(fieldValues[primaryField]).trim()) {
    return String(fieldValues[primaryField])
  }

  const entries = Object.entries(fieldValues)

  // Fallback: prefer a name-like field (Full Name, IGN, Name, …)
  const nameEntry = entries.find(([key]) => /name|ign/i.test(key))
  if (nameEntry && String(nameEntry[1]).trim()) return String(nameEntry[1])

  // Fallback: email-like field
  const emailEntry = entries.find(
    ([key, val]) => /email/i.test(key) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val))
  )
  if (emailEntry && String(emailEntry[1]).trim()) return String(emailEntry[1])

  const fallback = entries[1] ?? entries[0]
  return fallback ? String(fallback[1]) : 'Unknown'
}

// Rendered with position:fixed so cursor positions (raw clientX/clientY) always
// map correctly regardless of scroll or container layout.
function RemoteAdminCursors({ cursors }: { cursors: ScorePresenceCursor[] }) {
  if (cursors.length === 0) return null

  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999 }}>
      {cursors.map(cursor => {
        const color = cursorColor(cursor.admin_id)
        const name = cursor.admin_name.split(' ')[0] || 'Admin'

        return (
          <div
            key={cursor.admin_id}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              // translate with px values positions relative to the fixed viewport origin
              transform: `translate(${cursor.cursor_x}px, ${cursor.cursor_y}px)`,
              transition: 'transform 55ms linear',
              willChange: 'transform',
            }}
          >
            {/* Arrow cursor */}
            <svg
              width="20" height="24" viewBox="0 0 20 24" fill="none"
              style={{ display: 'block', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.3))' }}
            >
              <path
                d="M3 1L3 20L7.5 15L11 22.5L13.5 21.5L10 14H17L3 1Z"
                fill={color}
                stroke="white"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            {/* Name label */}
            <div
              style={{
                position: 'absolute',
                top: 20,
                left: 14,
                padding: '3px 8px',
                borderRadius: 6,
                background: color,
                color: 'white',
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.4,
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 10px rgba(0,0,0,0.22)',
              }}
            >
              {name}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function cursorColor(id: string) {
  const colors = ['#ec5751', '#6bce4d', '#7ab8e6', '#f5b945', '#bd7df0', '#34d3b4']
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0
  return colors[Math.abs(hash) % colors.length]
}
