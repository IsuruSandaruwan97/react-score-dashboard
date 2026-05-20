import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id: eventId } = await params
    const supabase = createServiceClient()

    // Get all criteria for all rounds of this event
    const { data: criteria, error: cErr } = await supabase
      .from('scoring_criteria')
      .select('id, rounds!inner(event_id)')
      .eq('rounds.event_id', eventId)

    if (cErr) throw new Error(cErr.message)
    if (!criteria || criteria.length === 0) return NextResponse.json({ stats: null })

    const criterionIds = criteria.map((c: { id: string }) => c.id)

    // Fetch scores with player_id so we can sum per player
    const { data: scoresData, error: sErr } = await supabase
      .from('scores')
      .select('player_id, score')
      .in('criterion_id', criterionIds)
      .not('score', 'is', null)

    if (sErr) throw new Error(sErr.message)
    if (!scoresData || scoresData.length === 0) return NextResponse.json({ stats: null })

    // Sum scores per player, then compute highest and average total
    const totalsMap: Record<string, number> = {}
    for (const { player_id, score } of scoresData) {
      totalsMap[player_id] = (totalsMap[player_id] ?? 0) + (score as number)
    }

    const totals = Object.values(totalsMap)
    if (totals.length === 0) return NextResponse.json({ stats: null })

    return NextResponse.json({
      stats: {
        highestScore: Math.max(...totals),
        avgScore: Math.round(totals.reduce((a, b) => a + b, 0) / totals.length),
      },
    })
  } catch (err) {
    console.error('GET /api/events/[id]/stats:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
