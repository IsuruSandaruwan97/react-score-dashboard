import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const roundId = request.nextUrl.searchParams.get('roundId')
    const eventId = request.nextUrl.searchParams.get('eventId')

    if (!roundId && !eventId) return NextResponse.json({ error: 'roundId or eventId required' }, { status: 400 })

    const supabase = createServiceClient()

    if (eventId) {
      const { data, error } = await supabase.rpc('get_event_leaderboard', {
        p_event_id: eventId,
        p_limit: 10,
      })
      if (error) throw new Error(error.message)
      return NextResponse.json({ leaderboard: data ?? [] })
    }

    const { data, error } = await supabase.rpc('get_round_leaderboard', {
      p_round_id: roundId!,
      p_limit: 10,
    })

    if (error) throw new Error(error.message)

    return NextResponse.json({ leaderboard: data ?? [] })
  } catch (err) {
    console.error('GET /api/leaderboard:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
