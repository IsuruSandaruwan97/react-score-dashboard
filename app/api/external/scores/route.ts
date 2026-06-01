import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

/**
 * Voting endpoint. Each call fully replaces the vote counts for the
 * configured criterion. Score = vote_count × criterion.max_score.
 *
 * POST /api/external/scores
 * Header: X-API-Key: <EXTERNAL_API_KEY>
 * Body:
 *   {
 *     "event_id": "<uuid>",
 *     "votes": { "<identifier_value>": <vote_count>, ... }
 *   }
 */
export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get('x-api-key')
    if (!apiKey || !process.env.EXTERNAL_API_KEY || apiKey !== process.env.EXTERNAL_API_KEY) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rawText = await request.text()
    let body: { event_id?: string; votes?: Record<string, number> }
    try {
      body = JSON.parse(rawText)
    } catch (parseErr) {
      console.error('POST /api/external/scores — JSON parse failed:', parseErr, '\nRaw body:', rawText)
      return NextResponse.json({ error: 'Invalid JSON body', detail: String(parseErr) }, { status: 400 })
    }

    console.log('POST /api/external/scores — received body:', JSON.stringify(body))

    const { event_id, votes } = body

    if (!event_id) {
      return NextResponse.json({ error: 'event_id is required' }, { status: 400 })
    }
    if (!votes || typeof votes !== 'object' || Array.isArray(votes)) {
      return NextResponse.json(
        { error: 'votes must be an object mapping identifier → vote count, e.g. {"PlayerName": 5}' },
        { status: 400 }
      )
    }

    const supabase = createServiceClient()

    // Fetch event with its API config
    const { data: event, error: evErr } = await supabase
      .from('events')
      .select('id, is_enabled, external_api_enabled, external_api_ign_field, external_api_round_id, external_api_criterion_id')
      .eq('id', event_id)
      .single()

    if (evErr || !event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    if (!event.is_enabled) return NextResponse.json({ error: 'Event is not enabled' }, { status: 403 })
    if (!event.external_api_enabled) return NextResponse.json({ error: 'External API is not enabled for this event' }, { status: 403 })
    if (!event.external_api_criterion_id) return NextResponse.json({ error: 'No criterion configured for this event\'s external API' }, { status: 400 })
    if (!event.external_api_round_id) return NextResponse.json({ error: 'No round configured for this event\'s external API' }, { status: 400 })

    // Validate round is enabled
    const { data: round, error: rErr } = await supabase
      .from('rounds')
      .select('id, is_enabled')
      .eq('id', event.external_api_round_id)
      .single()

    if (rErr || !round) return NextResponse.json({ error: 'Configured round not found' }, { status: 400 })
    if (!round.is_enabled) return NextResponse.json({ error: 'Configured round is not enabled' }, { status: 403 })

    // Fetch criterion with max_score
    const { data: criterion, error: cErr } = await supabase
      .from('scoring_criteria')
      .select('id, name, max_score')
      .eq('id', event.external_api_criterion_id)
      .single()

    if (cErr || !criterion) return NextResponse.json({ error: 'Configured criterion not found' }, { status: 400 })

    const ignField: string = event.external_api_ign_field || 'IGN'
    const maxScore: number = criterion.max_score ?? 1

    // Fetch all players for the event
    const { data: allPlayers, error: pErr } = await supabase
      .from('players')
      .select('id, field_values')
      .eq('event_id', event_id)

    if (pErr) throw new Error(pErr.message)

    const playersByIdentifier = new Map(
      (allPlayers ?? []).map(p => [
        String((p.field_values as Record<string, unknown>)[ignField] ?? '').toLowerCase(),
        p as { id: string; field_values: Record<string, unknown> },
      ])
    )

    type ResultEntry = {
      identifier: string
      votes: number
      score: number
      status: 'updated' | 'not_found'
    }
    const results: ResultEntry[] = []
    const broadcastQueue: { player_id: string; score: number }[] = []

    for (const [identifier, voteCount] of Object.entries(votes)) {
      const key = String(identifier).trim()
      if (!key) continue

      const player = playersByIdentifier.get(key.toLowerCase())
      if (!player) {
        results.push({ identifier: key, votes: voteCount, score: 0, status: 'not_found' })
        continue
      }

      const score = Number(voteCount) * maxScore

      await supabase.from('scores').upsert(
        {
          player_id: player.id,
          criterion_id: criterion.id,
          score,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'player_id,criterion_id' }
      )

      broadcastQueue.push({ player_id: player.id, score })
      results.push({ identifier: key, votes: Number(voteCount), score, status: 'updated' })
    }

    // Broadcast score updates so connected score-entry clients update live
    if (broadcastQueue.length > 0) {
      await new Promise<void>((resolve) => {
        const channelName = `scores:${event_id}:${event.external_api_round_id}`
        const ch = supabase.channel(channelName)
        let resolved = false
        const done = () => {
          if (resolved) return
          resolved = true
          supabase.removeChannel(ch).catch(() => {})
          resolve()
        }
        const timeout = setTimeout(done, 4000)
        ch.subscribe(async (status) => {
          if (status !== 'SUBSCRIBED') return
          clearTimeout(timeout)
          for (const u of broadcastQueue) {
            await ch.send({
              type: 'broadcast',
              event: 'SCORE_UPDATE',
              payload: {
                type: 'SCORE_UPDATE',
                player_id: u.player_id,
                criterion_id: criterion.id,
                score: u.score,
                updated_by: 'external_api',
              },
            })
          }
          done()
        })
      })
    }

    return NextResponse.json({
      ok: true,
      criterion: criterion.name,
      max_score_per_vote: maxScore,
      results,
    })
  } catch (err) {
    console.error('POST /api/external/scores:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
