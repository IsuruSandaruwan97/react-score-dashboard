import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id').eq('id', session.user.id).single()
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { player_id, criterion_id, locked_by, locked_by_name } = await request.json()
    await supabase.from('score_locks').upsert(
      { player_id, criterion_id, locked_by, locked_by_name },
      { onConflict: 'player_id,criterion_id' }
    )

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/score-locks:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id').eq('id', session.user.id).single()
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { player_id, criterion_id } = await request.json()
    await supabase.from('score_locks')
      .delete()
      .eq('player_id', player_id)
      .eq('criterion_id', criterion_id)
      .eq('locked_by', admin.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/score-locks:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
