import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction, getIpFromRequest } from '@/lib/audit'

async function getCurrentAdmin() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) return null

  const supabase = createServiceClient()
  const { data: admin } = await supabase
    .from('user')
    .select('id, name, role, is_active')
    .eq('id', session.user.id)
    .single()

  if (!admin || !admin.is_active) return null
  return { supabase, admin }
}

export async function GET(request: NextRequest) {
  try {
    const current = await getCurrentAdmin()
    if (!current) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { supabase, admin } = current

    const page = Math.max(parseInt(request.nextUrl.searchParams.get('page') ?? '1', 10) || 1, 1)
    const pageSize = Math.max(parseInt(request.nextUrl.searchParams.get('pageSize') ?? '9', 10) || 9, 1)
    const search = (request.nextUrl.searchParams.get('search') ?? '').trim()
    const status = request.nextUrl.searchParams.get('status') ?? 'all'
    const includeStats = request.nextUrl.searchParams.get('includeStats') === '1'
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let query = supabase
      .from('events')
      .select('id, name, description, banner_color, is_enabled, created_at, rounds:rounds!event_id(count), players:players(count)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    if (admin.role !== 'super_admin') query = query.eq('is_enabled', true)
    if (search) query = query.ilike('name', `%${search}%`)
    if (status === 'active') query = query.eq('is_enabled', true)
    if (status === 'disabled') query = query.eq('is_enabled', false)

    const { data: events, count: total, error } = await query
    if (error) throw new Error(error.message)

    if (!includeStats) {
      return NextResponse.json({ events: events ?? [], total: total ?? 0 })
    }

    let statsTotalQuery = supabase.from('events').select('*', { count: 'exact', head: true })
    let statsActiveQuery = supabase.from('events').select('*', { count: 'exact', head: true }).eq('is_enabled', true)
    let roundsQuery = supabase.from('rounds').select('*', { count: 'exact', head: true })
    let playersQuery = supabase.from('players').select('*', { count: 'exact', head: true })
    if (admin.role !== 'super_admin') {
      statsTotalQuery = statsTotalQuery.eq('is_enabled', true)
      roundsQuery = roundsQuery.in(
        'event_id',
        (await supabase.from('events').select('id').eq('is_enabled', true)).data?.map(e => e.id) ?? []
      )
      playersQuery = playersQuery.in(
        'event_id',
        (await supabase.from('events').select('id').eq('is_enabled', true)).data?.map(e => e.id) ?? []
      )
    }

    const [
      { count: statsTotal },
      { count: statsActive },
      { count: totalRounds },
      { count: totalPlayers },
    ] = await Promise.all([statsTotalQuery, statsActiveQuery, roundsQuery, playersQuery])

    return NextResponse.json({
      events: events ?? [],
      total: total ?? 0,
      stats: {
        total: statsTotal ?? 0,
        active: statsActive ?? 0,
        disabled: (statsTotal ?? 0) - (statsActive ?? 0),
        totalRounds: totalRounds ?? 0,
        totalPlayers: totalPlayers ?? 0,
      },
    })
  } catch (err) {
    console.error('GET /api/events:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const current = await getCurrentAdmin()
    if (!current) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { supabase, admin } = current
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { name, description, bannerColor, rounds, fields, roundsConnected, advanceCount, judges } = await request.json()

    const { data: event, error: evErr } = await supabase
      .from('events')
      .insert({
        name,
        description: description || null,
        banner_color: bannerColor,
        is_enabled: false,
        rounds_connected: roundsConnected ?? false,
        connected_rounds_advance_count: roundsConnected ? (advanceCount ?? null) : null,
        created_by: admin.id,
      })
      .select('id').single()
    if (evErr || !event) throw new Error(evErr?.message ?? 'Failed to create event')

    for (let i = 0; i < rounds.length; i++) {
      const r = rounds[i]
      const { data: round, error: rErr } = await supabase
        .from('rounds')
        .insert({ event_id: event.id, name: r.name, order_index: i, is_enabled: false })
        .select('id').single()
      if (rErr || !round) throw new Error('Failed to create round')

      for (let j = 0; j < r.criteria.length; j++) {
        const c = r.criteria[j]
        const { error: cErr } = await supabase.from('scoring_criteria').insert({
          round_id: round.id, name: c.name,
          max_score: c.maxScore ? parseInt(c.maxScore) : null, order_index: j,
        })
        if (cErr) throw new Error('Failed to create criterion')
      }
    }

    for (let i = 0; i < fields.length; i++) {
      const f = fields[i]
      const { error: fErr } = await supabase.from('player_field_definitions').insert({
        event_id: event.id, field_name: f.fieldName,
        field_type: f.fieldType, is_required: f.isRequired, is_primary: f.isPrimary ?? false,
        show_in_table: f.showInTable ?? true,
        is_sort_default: f.isSortDefault ?? false, sort_default_direction: f.sortDirection ?? 'asc',
        order_index: i,
      })
      if (fErr) throw new Error('Failed to create field definition')
    }

    if (judges && judges.length > 0) {
      await supabase.from('event_judges').insert(
        (judges as { name: string }[]).map((j, i) => ({
          event_id: event.id,
          name: j.name,
          order_index: i,
        }))
      )
    }

    await logAction({ supabase, admin, action: 'CREATE', targetType: 'event', targetId: event.id, details: `Created event: ${name}`, ipAddress: getIpFromRequest(request) })

    return NextResponse.json({ id: event.id })
  } catch (err) {
    console.error('POST /api/events:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
