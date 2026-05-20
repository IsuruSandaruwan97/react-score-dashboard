'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ScorePresenceState, LockedCellsMap, Admin } from '@/types'

interface UsePresenceOptions {
  eventId: string
  roundId: string
  criterionIds: string[]
  currentAdmin: Pick<Admin, 'id' | 'name'>
}

export function usePresence({ eventId, roundId, criterionIds, currentAdmin }: UsePresenceOptions) {
  const [lockedCells, setLockedCells] = useState<LockedCellsMap>({})
  const [onlineAdmins, setOnlineAdmins] = useState<ScorePresenceState[]>([])
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const currentEditingRef = useRef<{ playerId: string; criterionId: string } | null>(null)

  // Separate maps so presence and DB locks can coexist
  const presenceLocksRef = useRef<LockedCellsMap>({})
  const dbLocksRef = useRef<LockedCellsMap>({})

  const mergeLocks = useCallback(() => {
    setLockedCells({ ...dbLocksRef.current, ...presenceLocksRef.current })
  }, [])

  const rebuildPresenceLocks = useCallback(
    (presences: ScorePresenceState[]) => {
      const map: LockedCellsMap = {}
      for (const p of presences) {
        if (p.admin_id === currentAdmin.id) continue
        if (p.editing_player_id && p.editing_criterion_id) {
          map[`${p.editing_player_id}:${p.editing_criterion_id}`] = p.admin_name
        }
      }
      presenceLocksRef.current = map
      setOnlineAdmins(presences)
      mergeLocks()
    },
    [currentAdmin.id, mergeLocks]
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
          await channel.track({
            admin_id: currentAdmin.id,
            admin_name: currentAdmin.name,
            editing_player_id: null,
            editing_criterion_id: null,
          } satisfies ScorePresenceState)
        }
      })

    const handleBeforeUnload = () => channel.untrack()
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      channel.untrack()
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [eventId, roundId, currentAdmin.id, currentAdmin.name, rebuildPresenceLocks])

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
    channelRef.current?.track({
      admin_id: currentAdmin.id,
      admin_name: currentAdmin.name,
      editing_player_id: playerId,
      editing_criterion_id: criterionId,
    } satisfies ScorePresenceState)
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
  }, [currentAdmin.id, currentAdmin.name])

  const clearEditing = useCallback(async () => {
    const editing = currentEditingRef.current
    currentEditingRef.current = null
    channelRef.current?.track({
      admin_id: currentAdmin.id,
      admin_name: currentAdmin.name,
      editing_player_id: null,
      editing_criterion_id: null,
    } satisfies ScorePresenceState)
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
  }, [currentAdmin.id, currentAdmin.name])

  return { lockedCells, setEditing, clearEditing, onlineAdmins }
}
