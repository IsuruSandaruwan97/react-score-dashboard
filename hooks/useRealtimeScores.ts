'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createChannel, type RealtimeChannel } from '@/lib/realtime/client'
import type { ScoreUpdateBroadcast, ScoresMap } from '@/types'

interface UseRealtimeScoresOptions {
  eventId: string
  roundId: string
  criterionIds?: string[]
  initialScores?: ScoresMap
  onScoreUpdate?: (playerId: string, criterionId: string, score: number) => void
}

export function useRealtimeScores({
  eventId,
  roundId,
  // criterionIds accepted for caller compatibility; broadcast channel handles filtering
  criterionIds: _criterionIds,
  initialScores = {},
  onScoreUpdate,
}: UseRealtimeScoresOptions) {
  const [scores, setScores] = useState<ScoresMap>(initialScores)
  const [flashingCells, setFlashingCells] = useState<Set<string>>(new Set())
  const [isConnected, setIsConnected] = useState(true)
  const channelRef = useRef<RealtimeChannel | null>(null)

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
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_id: playerId,
          criterion_id: criterionId,
          score,
        }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({})) as { error?: string }
        throw new Error(json.error ?? 'Failed to save score')
      }

      setScores(prev => ({ ...prev, [`${playerId}:${criterionId}`]: score }))

      if (channelRef.current) {
        channelRef.current.send('SCORE_UPDATE', {
          type: 'SCORE_UPDATE',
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
    const channel = createChannel(`scores:${eventId}:${roundId}`)
    channelRef.current = channel
    let dropped = false

    channel
      .onBroadcast('SCORE_UPDATE', ({ payload: message }) => {
        const payload = message as ScoreUpdateBroadcast
        const key = `${payload.player_id}:${payload.criterion_id}`
        setScores(prev => ({ ...prev, [key]: payload.score }))
        flashCell(key)
        onScoreUpdate?.(payload.player_id, payload.criterion_id, payload.score)
      })
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
        // Catch up on anything missed while disconnected.
        if (status === 'SUBSCRIBED' && dropped) fetchScores()
        dropped = status !== 'SUBSCRIBED'
      })

    return () => {
      channel.unsubscribe()
      channelRef.current = null
    }
  }, [eventId, roundId, flashCell, onScoreUpdate, fetchScores])

  const broadcastUpdate = useCallback(
    (playerId: string, criterionId: string, score: number) => {
      const key = `${playerId}:${criterionId}`
      setScores(prev => ({ ...prev, [key]: score }))
      flashCell(key)
      if (channelRef.current) {
        channelRef.current.send('SCORE_UPDATE', {
          type: 'SCORE_UPDATE',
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
