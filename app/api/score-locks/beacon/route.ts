import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'

// Deletes all score_locks held by the current user.
// Called on mount (to clear stale locks from a previous crash/refresh)
// and via navigator.sendBeacon on beforeunload (survives tab close).
export async function POST(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    await db.from('score_locks').delete().eq('locked_by', session.user.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/score-locks/beacon:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
