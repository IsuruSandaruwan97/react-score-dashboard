'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { broadcastScoreUpdate } from '@/lib/realtime'
import type { ScoreUpdateBroadcast, ScoresMap } from '@/types'

interface UseRealtimeScoresOptions {
  eventId: string
  roundId: string
  initialScores?: ScoresMap
  onScoreUpdate?: (playerId: string, criterionId: string, score: number) => void
}

export function useRealtimeScores({
  eventId,
  roundId,
  initialScores = {},
  onScoreUpdate,
}: UseRealtimeScoresOptions) {
  const [scores, setScores] = useState<ScoresMap>(initialScores)
  const [flashingCells, setFlashingCells] = useState<Set<string>>(new Set())
  const [isConnected, setIsConnected] = useState(true)
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)

  const flashCell = useCallback((key: string) => {
    setFlashingCells(prev => new Set(prev).add(key))
    setTimeout(() => {
      setFlashingCells(prev => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
    }, 800)
  }, [])

  const updateScore = useCallback(
    async (playerId: string, criterionId: string, score: number, updatedBy: string) => {
      await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_id: playerId,
          criterion_id: criterionId,
          score,
          updated_by: updatedBy,
          updated_at: new Date().toISOString(),
        }),
      })

      setScores(prev => ({ ...prev, [`${playerId}:${criterionId}`]: score }))

      if (channelRef.current) {
        broadcastScoreUpdate(channelRef.current, {
          player_id: playerId,
          criterion_id: criterionId,
          score,
          updated_by: updatedBy,
        })
      }
    },
    []
  )

  const fetchScores = useCallback(async () => {
    if (!roundId) return
    const res = await fetch(`/api/scores?roundId=${roundId}`, { cache: 'no-store' })
    if (!res.ok) return
    const json = await res.json()
    setScores((json.scores ?? {}) as ScoresMap)
  }, [roundId])

  useEffect(() => {
    fetchScores()
  }, [fetchScores])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(`scores:${eventId}:${roundId}`)
    channelRef.current = channel

    channel
      .on('broadcast', { event: 'SCORE_UPDATE' }, ({ payload }: { payload: ScoreUpdateBroadcast }) => {
        const key = `${payload.player_id}:${payload.criterion_id}`
        setScores(prev => ({ ...prev, [key]: payload.score }))
        flashCell(key)
        onScoreUpdate?.(payload.player_id, payload.criterion_id, payload.score)
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'scores' },
        (payload: { new: Record<string, unknown> }) => {
          const record = payload.new
          if (!record) return
          const playerId = record.player_id as string
          const criterionId = record.criterion_id as string
          const score = record.score as number | null
          // Only handle criteria belonging to this round
          if (criterionIdsRef.current.size > 0 && !criterionIdsRef.current.has(criterionId)) return
          const key = `${playerId}:${criterionId}`
          // Skip if score hasn't changed — avoids double-flash when admin saves normally
          setScores(prev => {
            if (prev[key] === score) return prev
            flashCell(key)
            onScoreUpdate?.(playerId, criterionId, score ?? 0)
            return { ...prev, [key]: score }
          })
        }
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
      })

    return () => {
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [eventId, roundId, flashCell, onScoreUpdate])

  const broadcastUpdate = useCallback(
    (playerId: string, criterionId: string, score: number) => {
      const key = `${playerId}:${criterionId}`
      setScores(prev => ({ ...prev, [key]: score }))
      flashCell(key)
      if (channelRef.current) {
        broadcastScoreUpdate(channelRef.current, {
          player_id: playerId,
          criterion_id: criterionId,
          score,
          updated_by: '',
        })
      }
    },
    [flashCell]
  )

  return { scores, setScores, updateScore, broadcastUpdate, flashingCells, isConnected }
}
