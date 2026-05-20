import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'

// Deletes all score_locks held by the current user.
// Called on mount (to clear stale locks from a previous crash/refresh)
// and via navigator.sendBeacon on beforeunload (survives tab close).
export async function POST(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    await supabase.from('score_locks').delete().eq('locked_by', session.user.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/score-locks/beacon:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
