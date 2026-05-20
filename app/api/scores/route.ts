import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'

async function getAuthedServiceClient() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) return null
  return createServiceClient()
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await getAuthedServiceClient()
    if (!supabase) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const roundId = request.nextUrl.searchParams.get('roundId')
    if (!roundId) return NextResponse.json({ error: 'roundId required' }, { status: 400 })

    const { data: criteria, error: cErr } = await supabase
      .from('scoring_criteria')
      .select('id')
      .eq('round_id', roundId)

    if (cErr) throw new Error(cErr.message)
    if (!criteria || criteria.length === 0) return NextResponse.json({ scores: {} })

    const criterionIds = criteria.map((c: { id: string }) => c.id)

    const { data: scoresData, error: sErr } = await supabase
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
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id').eq('id', session.user.id).single()
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { player_id, criterion_id, score, updated_by, updated_at } = await request.json()

    const { error } = await supabase.from('scores').upsert(
      { player_id, criterion_id, score, updated_by, updated_at },
      { onConflict: 'player_id,criterion_id' }
    )
    if (error) throw new Error(error.message)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/scores:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
