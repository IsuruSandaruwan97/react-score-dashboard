import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { validateScores } from '@/lib/scores'

export async function GET(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const playerId = request.nextUrl.searchParams.get('playerId')
    const criterionId = request.nextUrl.searchParams.get('criterionId')
    if (!playerId || !criterionId)
      return NextResponse.json({ error: 'playerId and criterionId required' }, { status: 400 })

    const db = getDb()
    const { data, error } = await db
      .from('judge_scores')
      .select('judge_id, score')
      .eq('player_id', playerId)
      .eq('criterion_id', criterionId)

    if (error) throw new Error(error.message)
    return NextResponse.json({ judgeScores: data ?? [] })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { playerId, criterionId, judgeScores } = await request.json() as {
      playerId: string
      criterionId: string
      judgeScores: { judgeId: string; score: number | null }[]
    }

    if (!Array.isArray(judgeScores)) return NextResponse.json({ error: 'judgeScores is required' }, { status: 400 })
    const invalid = await validateScores(playerId, criterionId, judgeScores.map(js => js.score))
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })

    // Upsert each judge's score
    for (const js of judgeScores) {
      await db.from('judge_scores').upsert(
        {
          player_id: playerId,
          criterion_id: criterionId,
          judge_id: js.judgeId,
          score: js.score,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'player_id,criterion_id,judge_id' }
      )
    }

    // Compute average of all non-null judge scores for this player/criterion
    const { data: allScores } = await db
      .from('judge_scores')
      .select('score')
      .eq('player_id', playerId)
      .eq('criterion_id', criterionId)
      .not('score', 'is', null)

    const nonNull = (allScores ?? []).filter(s => s.score !== null)
    const total = nonNull.reduce((sum, s) => sum + (s.score ?? 0), 0)

    // Upsert aggregate into the main scores table (triggers realtime update)
    await db.from('scores').upsert(
      {
        player_id: playerId,
        criterion_id: criterionId,
        score: total,
        updated_by: session.user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'player_id,criterion_id' }
    )

    return NextResponse.json({ ok: true, aggregateScore: total })
  } catch (err) {
    console.error('POST /api/judge-scores:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
