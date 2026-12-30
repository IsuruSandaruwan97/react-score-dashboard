import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { logAction, getIpFromRequest } from '@/lib/audit'

interface CriterionInput {
  id?: string
  name: string
  max_score: string
}

export async function POST(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { roundId, criteria, roundName, eventName } = await request.json() as {
      roundId: string
      criteria: CriterionInput[]
      roundName: string
      eventName: string
    }

    for (let i = 0; i < criteria.length; i++) {
      const c = criteria[i]
      const maxScore = c.max_score ? parseInt(c.max_score) : null
      if (c.id) {
        await db.from('scoring_criteria')
          .update({ name: c.name, max_score: maxScore, order_index: i })
          .eq('id', c.id)
      } else {
        await db.from('scoring_criteria').insert({
          round_id: roundId, name: c.name, max_score: maxScore, order_index: i,
        })
      }
    }

    await logAction({ db, admin, action: 'UPDATE', targetType: 'round', targetId: roundId, details: `Updated criteria for round: ${roundName} in event: ${eventName}`, ipAddress: getIpFromRequest(request) })

    const { data: updatedCriteria } = await db
      .from('scoring_criteria')
      .select('*')
      .eq('round_id', roundId)
      .order('order_index')

    return NextResponse.json({ ok: true, criteria: updatedCriteria ?? [] })
  } catch (err) {
    console.error('POST /api/scoring-criteria:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
