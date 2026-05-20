'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ScorePresenceState, LockedCellsMap, Admin, ScorePresenceCursor, ScoreCursorPresenceState } from '@/types'

interface UsePresenceOptions {
  eventId: string
  roundId: string
  criterionIds: string[]
  currentAdmin: Pick<Admin, 'id' | 'name'>
}

export function usePresence({ eventId, roundId, criterionIds, currentAdmin }: UsePresenceOptions) {
  const [lockedCells, setLockedCells] = useState<LockedCellsMap>({})
  const [onlineAdmins, setOnlineAdmins] = useState<ScorePresenceState[]>([])
  const [remoteCursors, setRemoteCursors] = useState<ScorePresenceCursor[]>([])
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const cursorChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const currentEditingRef = useRef<{ playerId: string; criterionId: string } | null>(null)
  const cursorRef = useRef<{ x: number; y: number; updatedAt: number } | null>(null)
  const cursorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Separate maps so presence and DB locks can coexist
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

  const trackCursorPresence = useCallback(() => {
    const cursor = cursorRef.current
    cursorChannelRef.current?.track({
      admin_id: currentAdmin.id,
      admin_name: currentAdmin.name,
      cursor_x: cursor?.x ?? null,
      cursor_y: cursor?.y ?? null,
      cursor_updated_at: cursor?.updatedAt ?? null,
    } satisfies ScoreCursorPresenceState)
  }, [currentAdmin.id, currentAdmin.name])

  const rebuildPresenceLocks = useCallback(
    (presences: ScorePresenceState[]) => {
      const map: LockedCellsMap = {}
      for (const p of presences) {
        if (p.admin_id !== currentAdmin.id) {
          if (p.editing_player_id && p.editing_criterion_id) {
            map[`${p.editing_player_id}:${p.editing_criterion_id}`] = p.admin_name
          }
        }
      }
      presenceLocksRef.current = map
      setOnlineAdmins(presences)
      mergeLocks()
    },
    [currentAdmin.id, mergeLocks]
  )

  const rebuildRemoteCursors = useCallback(
    (presences: ScoreCursorPresenceState[]) => {
      const cursorsByAdmin = new Map<string, ScorePresenceCursor & { updatedAt: number }>()
      for (const p of presences) {
        if (p.admin_id === currentAdmin.id) continue
        if (typeof p.cursor_x !== 'number' || typeof p.cursor_y !== 'number') continue

        const updatedAt = p.cursor_updated_at ?? 0
        const existing = cursorsByAdmin.get(p.admin_id)
        if (!existing || updatedAt >= existing.updatedAt) {
          cursorsByAdmin.set(p.admin_id, {
            admin_id: p.admin_id,
            admin_name: p.admin_name,
            cursor_x: Math.min(1, Math.max(0, p.cursor_x)),
            cursor_y: Math.min(1, Math.max(0, p.cursor_y)),
            updatedAt,
          })
        }
      }

      setRemoteCursors(Array.from(cursorsByAdmin.values()).map(cursor => ({
        admin_id: cursor.admin_id,
        admin_name: cursor.admin_name,
        cursor_x: cursor.cursor_x,
        cursor_y: cursor.cursor_y,
      })))
    },
    [currentAdmin.id]
  )

  // Presence channel subscription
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
        if (status === 'SUBSCRIBED') {
          trackPresence()
        }
      })

    const handleBeforeUnload = () => channel.untrack()
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      channel.untrack()
      supabase.removeChannel(channel)
      channelRef.current = null
      if (cursorTimerRef.current) clearTimeout(cursorTimerRef.current)
    }
  }, [eventId, roundId, rebuildPresenceLocks, trackPresence])

  // Event-scoped cursor presence. This intentionally follows the score page,
  // while score cell locks remain scoped to the active round.
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(`presence:score-cursors:${eventId}`)
    cursorChannelRef.current = channel

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<ScoreCursorPresenceState>()
        rebuildRemoteCursors(Object.values(state).flat())
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') trackCursorPresence()
      })

    const handleBeforeUnload = () => channel.untrack()
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      channel.untrack()
      supabase.removeChannel(channel)
      cursorChannelRef.current = null
      setRemoteCursors([])
      if (cursorTimerRef.current) clearTimeout(cursorTimerRef.current)
    }
  }, [eventId, rebuildRemoteCursors, trackCursorPresence])

  // DB fallback: fetch existing locks on mount / round change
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

  // DB fallback: Realtime subscription on score_locks
  useEffect(() => {
    if (!criterionIds.length) return
    const supabase = createClient()
    const channel = supabase
      .channel(`score_locks:${eventId}:${roundId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'score_locks' },
        (payload) => {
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
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criterionIdsKey, eventId, roundId, currentAdmin.id, mergeLocks])

  const setEditing = useCallback(async (playerId: string, criterionId: string) => {
    currentEditingRef.current = { playerId, criterionId }
    trackPresence()
    // DB upsert (fire-and-forget)
    fetch('/api/score-locks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player_id: playerId,
        criterion_id: criterionId,
        locked_by: currentAdmin.id,
        locked_by_name: currentAdmin.name,
      }),
    }).catch(() => {})
  }, [currentAdmin.id, currentAdmin.name, trackPresence])

  const clearEditing = useCallback(async () => {
    const editing = currentEditingRef.current
    currentEditingRef.current = null
    trackPresence()
    // DB delete (fire-and-forget)
    if (editing) {
      fetch('/api/score-locks', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_id: editing.playerId,
          criterion_id: editing.criterionId,
        }),
      }).catch(() => {})
    }
  }, [trackPresence])

  const updateCursor = useCallback((x: number, y: number) => {
    cursorRef.current = {
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
      updatedAt: Date.now(),
    }
    if (cursorTimerRef.current) return
    cursorTimerRef.current = setTimeout(() => {
      cursorTimerRef.current = null
      trackCursorPresence()
    }, 50)
  }, [trackCursorPresence])

  const clearCursor = useCallback(() => {
    cursorRef.current = null
    if (cursorTimerRef.current) {
      clearTimeout(cursorTimerRef.current)
      cursorTimerRef.current = null
    }
    trackCursorPresence()
  }, [trackCursorPresence])

  return { lockedCells, setEditing, clearEditing, onlineAdmins, remoteCursors, updateCursor, clearCursor }
}
