import { createClient } from '@/lib/supabase/client'
import type { ScoreUpdateBroadcast } from '@/types'

export function getScoreChannel(eventId: string, roundId: string) {
  const supabase = createClient()
  return supabase.channel(`scores:${eventId}:${roundId}`)
}

export function getPresenceChannel(eventId: string, roundId: string) {
  const supabase = createClient()
  return supabase.channel(`presence:scores:${eventId}:${roundId}`)
}

export function getGlobalPresenceChannel() {
  const supabase = createClient()
  return supabase.channel('presence:global')
}

export function broadcastScoreUpdate(
  channel: ReturnType<typeof getScoreChannel>,
  payload: Omit<ScoreUpdateBroadcast, 'type'>
) {
  return channel.send({
    type: 'broadcast',
    event: 'SCORE_UPDATE',
    payload: { type: 'SCORE_UPDATE', ...payload },
  })
}
