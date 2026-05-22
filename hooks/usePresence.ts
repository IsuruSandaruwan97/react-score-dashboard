'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { updateGlobalIsEditing } from './useGlobalPresence'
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
  const locksChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const cursorChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const currentEditingRef = useRef<{ playerId: string; criterionId: string } | null>(null)
  const cursorRef = useRef<{ x: number; y: number } | null>(null)
  const cursorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cursorTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  // Single source of truth for lock state — mutated in-place, synced to React state
  const locksRef = useRef<LockedCellsMap>({})

  const trackPresence = useCallback(() => {
    const editing = currentEditingRef.current
    channelRef.current?.track({
      admin_id: currentAdmin.id,
      admin_name: currentAdmin.name,
      editing_player_id: editing?.playerId ?? null,
      editing_criterion_id: editing?.criterionId ?? null,
    } satisfies ScorePresenceState)
  }, [currentAdmin.id, currentAdmin.name])

  // ── Score-editing presence channel ────────────────────────────────────────
  // Used for: online admins list + detecting disconnects to release stale locks
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(`presence:scores:${eventId}:${roundId}`)
    channelRef.current = channel

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<ScorePresenceState>()
        setOnlineAdmins(Object.values(state).flat())
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        // When another admin disconnects, remove any lock they were holding
        for (const p of leftPresences as unknown as ScorePresenceState[]) {
          if (p.admin_id === currentAdmin.id) continue
          if (p.editing_player_id && p.editing_criterion_id) {
            const key = `${p.editing_player_id}:${p.editing_criterion_id}`
            const next = { ...locksRef.current }
            delete next[key]
            locksRef.current = next
            setLockedCells({ ...next })
          }
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') trackPresence()
      })

    const handleBeforeUnload = () => {
      channel.untrack()
      // sendBeacon survives tab close / refresh; regular fetch would be cancelled
      navigator.sendBeacon('/api/score-locks/beacon')
    }
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      channel.untrack()
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [eventId, roundId, trackPresence, currentAdmin.id])

  // ── Broadcast-based lock channel ──────────────────────────────────────────
  // Instant (~30ms) lock/unlock events. DB is for persistence only (new joiners).
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(`locks:${eventId}:${roundId}`, {
      config: { broadcast: { self: false, ack: false } },
    })
    locksChannelRef.current = channel

    channel
      .on('broadcast', { event: 'lock_acquire' }, ({ payload }) => {
        const { admin_id, admin_name, player_id, criterion_id } = payload as {
          admin_id: string; admin_name: string; player_id: string; criterion_id: string
        }
        if (admin_id === currentAdmin.id) return
        locksRef.current = { ...locksRef.current, [`${player_id}:${criterion_id}`]: admin_name }
        setLockedCells({ ...locksRef.current })
      })
      .on('broadcast', { event: 'lock_release' }, ({ payload }) => {
        const { player_id, criterion_id } = payload as { player_id: string; criterion_id: string }
        const next = { ...locksRef.current }
        delete next[`${player_id}:${criterion_id}`]
        locksRef.current = next
        setLockedCells({ ...next })
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
      locksChannelRef.current = null
    }
  }, [eventId, roundId, currentAdmin.id])

  // ── DB lock snapshot ──────────────────────────────────────────────────────
  // On mount: clear own stale locks (from a previous crash/refresh), then load
  // any existing locks held by other admins via the service-client API.
  useEffect(() => {
    fetch('/api/score-locks/beacon', { method: 'POST' }).catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // mount only

  const criterionIdsKey = criterionIds.join(',')
  useEffect(() => {
    // Reset locks immediately so stale entries from the previous round don't linger
    locksRef.current = {}
    setLockedCells({})

    if (!criterionIds.length) return

    const params = new URLSearchParams({ criterionIds: criterionIds.join(',') })
    fetch(`/api/score-locks?${params}`)
      .then(r => r.json())
      .then(({ locks }: { locks: { player_id: string; criterion_id: string; locked_by: string; locked_by_name: string }[] }) => {
        const map: LockedCellsMap = {}
        for (const lock of locks ?? []) {
          if (lock.locked_by === currentAdmin.id) continue
          map[`${lock.player_id}:${lock.criterion_id}`] = lock.locked_by_name
        }
        locksRef.current = map
        setLockedCells({ ...map })
      })
      .catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criterionIdsKey, currentAdmin.id])

  // ── Broadcast-based cursor tracking ───────────────────────────────────────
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

  // ── Public API ────────────────────────────────────────────────────────────
  const setEditing = useCallback((playerId: string, criterionId: string) => {
    currentEditingRef.current = { playerId, criterionId }
    trackPresence()
    updateGlobalIsEditing(true)
    // Instant broadcast so other admins see the lock in ~30ms
    locksChannelRef.current?.send({
      type: 'broadcast',
      event: 'lock_acquire',
      payload: { admin_id: currentAdmin.id, admin_name: currentAdmin.name, player_id: playerId, criterion_id: criterionId },
    })
    // Persist to DB for admins who join later
    fetch('/api/score-locks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: playerId, criterion_id: criterionId, locked_by: currentAdmin.id, locked_by_name: currentAdmin.name }),
    }).catch(() => {})
  }, [currentAdmin.id, currentAdmin.name, trackPresence])

  const clearEditing = useCallback(() => {
    const editing = currentEditingRef.current
    currentEditingRef.current = null
    trackPresence()
    updateGlobalIsEditing(false)
    if (!editing) return
    // Instant broadcast so other admins see the unlock in ~30ms
    locksChannelRef.current?.send({
      type: 'broadcast',
      event: 'lock_release',
      payload: { player_id: editing.playerId, criterion_id: editing.criterionId },
    })
    // Remove from DB
    fetch('/api/score-locks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: editing.playerId, criterion_id: editing.criterionId }),
    }).catch(() => {})
  }, [trackPresence])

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
