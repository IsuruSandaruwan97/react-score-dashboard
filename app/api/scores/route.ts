import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { validateScores } from '@/lib/scores'

async function getAuthedServiceClient() {
  const session = await getActiveSession()
  if (!session?.user) return null
  return getDb()
}

export async function GET(request: NextRequest) {
  try {
    const db = await getAuthedServiceClient()
    if (!db) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const roundId = request.nextUrl.searchParams.get('roundId')
    if (!roundId) return NextResponse.json({ error: 'roundId required' }, { status: 400 })

    const { data: criteria, error: cErr } = await db
      .from('scoring_criteria')
      .select('id')
      .eq('round_id', roundId)

    if (cErr) throw new Error(cErr.message)
    if (!criteria || criteria.length === 0) return NextResponse.json({ scores: {} })

    const criterionIds = criteria.map((c: { id: string }) => c.id)

    const { data: scoresData, error: sErr } = await db
      .from('scores')
      .select('player_id, criterion_id, score')
      .in('criterion_id', criterionIds)

    if (sErr) throw new Error(sErr.message)

    const scores: Record<string, number> = {}
    for (const s of scoresData ?? []) {
      if (s.score != null) scores[`${s.player_id}:${s.criterion_id}`] = s.score
    }

    return NextResponse.json({ scores })
  } catch (err) {
    console.error('GET /api/scores:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
      .from('user').select('id').eq('id', session.user.id).single()
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { player_id, criterion_id, score } = await request.json()
    const invalid = await validateScores(player_id, criterion_id, [score])
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })

    const { error } = await db.from('scores').upsert(
      { player_id, criterion_id, score, updated_by: session.user.id, updated_at: new Date().toISOString() },
      { onConflict: 'player_id,criterion_id' }
    )
    if (error) throw new Error(error.message)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/scores:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
