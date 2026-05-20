'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ScorePresenceState, LockedCellsMap, Admin, ScorePresenceCursor } from '@/types'

interface UsePresenceOptions {
  eventId: string
  roundId: string
  criterionIds: string[]
  currentAdmin: Pick<Admin, 'id' | 'name'>
  cursorTrackingEnabled: boolean
}

export function usePresence({ eventId, roundId, criterionIds, currentAdmin, cursorTrackingEnabled }: UsePresenceOptions) {
  const [lockedCells, setLockedCells] = useState<LockedCellsMap>({})
  const [onlineAdmins, setOnlineAdmins] = useState<ScorePresenceState[]>([])
  const [remoteCursors, setRemoteCursors] = useState<ScorePresenceCursor[]>([])

  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const cursorChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const currentEditingRef = useRef<{ playerId: string; criterionId: string } | null>(null)
  const cursorRef = useRef<{ x: number; y: number } | null>(null)
  const cursorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Per-admin timers that remove stale cursors after inactivity
  const cursorTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const presenceLocksRef = useRef<LockedCellsMap>({})
  const dbLocksRef = useRef<LockedCellsMap>({})

  const mergeLocks = useCallback(() => {
    setLockedCells({ ...dbLocksRef.current, ...presenceLocksRef.current })
  }, [])

  const trackPresence = useCallback(() => {
    const editing = currentEditingRef.current
    channelRef.current?.track({
      admin_id: currentAdmin.id,
      admin_name: currentAdmin.name,
      editing_player_id: editing?.playerId ?? null,
      editing_criterion_id: editing?.criterionId ?? null,
    } satisfies ScorePresenceState)
  }, [currentAdmin.id, currentAdmin.name])

  const rebuildPresenceLocks = useCallback(
    (presences: ScorePresenceState[]) => {
      const map: LockedCellsMap = {}
      for (const p of presences) {
        if (p.admin_id !== currentAdmin.id && p.editing_player_id && p.editing_criterion_id) {
          map[`${p.editing_player_id}:${p.editing_criterion_id}`] = p.admin_name
        }
      }
      presenceLocksRef.current = map
      setOnlineAdmins(presences)
      mergeLocks()
    },
    [currentAdmin.id, mergeLocks]
  )

  // ── Score-editing presence channel ────────────────────────────────────────
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(`presence:scores:${eventId}:${roundId}`)
    channelRef.current = channel

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<ScorePresenceState>()
        rebuildPresenceLocks(Object.values(state).flat())
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') trackPresence()
      })

    const handleBeforeUnload = () => channel.untrack()
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      channel.untrack()
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [eventId, roundId, rebuildPresenceLocks, trackPresence])

  // ── Broadcast-based cursor tracking ───────────────────────────────────────
  // Uses Broadcast (not Presence) for low-latency fire-and-forget position updates.
  // Cursors arrive as raw viewport pixels (clientX/clientY) and are rendered
  // via position:fixed, so they always line up regardless of scroll or layout.
  useEffect(() => {
    if (!cursorTrackingEnabled) {
      setRemoteCursors([])
      return
    }
    const supabase = createClient()
    const channel = supabase.channel(`cursors:${eventId}`, {
      config: { broadcast: { self: false, ack: false } },
    })
    cursorChannelRef.current = channel

    channel
      .on('broadcast', { event: 'cursor_move' }, ({ payload }) => {
        const { admin_id, admin_name, x, y } = payload as {
          admin_id: string; admin_name: string; x: number; y: number
        }
        if (!admin_id || typeof x !== 'number' || typeof y !== 'number') return

        // Reset the stale-cursor timeout for this admin
        const prev = cursorTimeoutsRef.current.get(admin_id)
        if (prev) clearTimeout(prev)
        cursorTimeoutsRef.current.set(
          admin_id,
          setTimeout(() => {
            cursorTimeoutsRef.current.delete(admin_id)
            setRemoteCursors(cs => cs.filter(c => c.admin_id !== admin_id))
          }, 3000)
        )

        setRemoteCursors(cs => [
          ...cs.filter(c => c.admin_id !== admin_id),
          { admin_id, admin_name, cursor_x: x, cursor_y: y },
        ])
      })
      .on('broadcast', { event: 'cursor_leave' }, ({ payload }) => {
        const { admin_id } = payload as { admin_id: string }
        if (!admin_id) return
        const t = cursorTimeoutsRef.current.get(admin_id)
        if (t) clearTimeout(t)
        cursorTimeoutsRef.current.delete(admin_id)
        setRemoteCursors(cs => cs.filter(c => c.admin_id !== admin_id))
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
      cursorChannelRef.current = null
      setRemoteCursors([])
      for (const t of cursorTimeoutsRef.current.values()) clearTimeout(t)
      cursorTimeoutsRef.current.clear()
    }
  }, [eventId, cursorTrackingEnabled])

  // ── DB score-lock fallback ────────────────────────────────────────────────
  const criterionIdsKey = criterionIds.join(',')
  useEffect(() => {
    if (!criterionIds.length) return
    const supabase = createClient()
    supabase
      .from('score_locks')
      .select('player_id, criterion_id, locked_by, locked_by_name')
      .in('criterion_id', criterionIds)
      .then(({ data }) => {
        const map: LockedCellsMap = {}
        for (const lock of data ?? []) {
          if (lock.locked_by === currentAdmin.id) continue
          map[`${lock.player_id}:${lock.criterion_id}`] = lock.locked_by_name
        }
        dbLocksRef.current = map
        mergeLocks()
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criterionIdsKey, currentAdmin.id, mergeLocks])

  useEffect(() => {
    if (!criterionIds.length) return
    const supabase = createClient()
    const channel = supabase
      .channel(`score_locks:${eventId}:${roundId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'score_locks' }, (payload) => {
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const lock = payload.new as { player_id: string; criterion_id: string; locked_by: string; locked_by_name: string }
          if (lock.locked_by === currentAdmin.id) return
          if (!criterionIds.includes(lock.criterion_id)) return
          dbLocksRef.current[`${lock.player_id}:${lock.criterion_id}`] = lock.locked_by_name
        } else if (payload.eventType === 'DELETE') {
          const lock = payload.old as { player_id: string; criterion_id: string }
          delete dbLocksRef.current[`${lock.player_id}:${lock.criterion_id}`]
        }
        mergeLocks()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criterionIdsKey, eventId, roundId, currentAdmin.id, mergeLocks])

  // ── Public API ────────────────────────────────────────────────────────────
  const setEditing = useCallback(async (playerId: string, criterionId: string) => {
    currentEditingRef.current = { playerId, criterionId }
    trackPresence()
    fetch('/api/score-locks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: playerId, criterion_id: criterionId, locked_by: currentAdmin.id, locked_by_name: currentAdmin.name }),
    }).catch(() => {})
  }, [currentAdmin.id, currentAdmin.name, trackPresence])

  const clearEditing = useCallback(async () => {
    const editing = currentEditingRef.current
    currentEditingRef.current = null
    trackPresence()
    if (editing) {
      fetch('/api/score-locks', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_id: editing.playerId, criterion_id: editing.criterionId }),
      }).catch(() => {})
    }
  }, [trackPresence])

  // Throttled broadcast: sends at most once per 30ms, always with the latest position
  const updateCursor = useCallback((x: number, y: number) => {
    if (!cursorTrackingEnabled) return
    cursorRef.current = { x, y }
    if (cursorTimerRef.current) return
    cursorTimerRef.current = setTimeout(() => {
      cursorTimerRef.current = null
      const pos = cursorRef.current
      if (!pos) return
      cursorChannelRef.current?.send({
        type: 'broadcast',
        event: 'cursor_move',
        payload: { admin_id: currentAdmin.id, admin_name: currentAdmin.name, x: pos.x, y: pos.y },
      })
    }, 30)
  }, [cursorTrackingEnabled, currentAdmin.id, currentAdmin.name])

  const clearCursor = useCallback(() => {
    cursorRef.current = null
    if (cursorTimerRef.current) {
      clearTimeout(cursorTimerRef.current)
      cursorTimerRef.current = null
    }
    if (!cursorTrackingEnabled) return
    cursorChannelRef.current?.send({
      type: 'broadcast',
      event: 'cursor_leave',
      payload: { admin_id: currentAdmin.id },
    })
  }, [cursorTrackingEnabled, currentAdmin.id])

  return { lockedCells, setEditing, clearEditing, onlineAdmins, remoteCursors, updateCursor, clearCursor }
}
