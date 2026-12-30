import { getDb } from '@/lib/db'

/**
 * Check that scores may be saved for this participant and criterion.
 * Returns an error message to show, or null when everything is valid.
 */
export async function validateScores(playerId: unknown, criterionId: unknown, scores: unknown[]): Promise<string | null> {
  if (typeof playerId !== 'string' || typeof criterionId !== 'string') return 'Participant and criterion are required.'

  const db = getDb()
  const [{ data: criterion }, { data: player }] = await Promise.all([
    db.from('scoring_criteria').select('max_score, rounds(event_id, is_enabled)').eq('id', criterionId).single(),
    db.from('players').select('event_id').eq('id', playerId).single(),
  ])
  if (!criterion || !player || criterion.rounds.event_id !== player.event_id) {
    return 'Participant or criterion not found in this event.'
  }
  const { data: event } = await db.from('events').select('is_enabled').eq('id', player.event_id).single()
  if (!event?.is_enabled) return 'This event is not enabled.'
  if (!criterion.rounds.is_enabled) return 'This round is not enabled.'

  const max: number | null = criterion.max_score
  for (const score of scores) {
    if (score === null) continue
    if (typeof score !== 'number' || !Number.isInteger(score) || score < 0 || (max !== null && score > max)) {
      return max === null ? 'Score must be a whole number of 0 or more.' : `Score must be a whole number between 0 and ${max}.`
    }
  }
  return null
}
