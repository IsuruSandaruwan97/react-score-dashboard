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
  return { admin, supabase }
}

export async function GET(request: NextRequest) {
  try {
    const current = await getCurrentAdmin()
    if (!current) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { supabase } = current

    const page = Math.max(parseInt(request.nextUrl.searchParams.get('page') ?? '1', 10) || 1, 1)
    const pageSize = Math.max(parseInt(request.nextUrl.searchParams.get('pageSize') ?? '20', 10) || 20, 1)
    const search = (request.nextUrl.searchParams.get('search') ?? '').trim()
    const eventId = request.nextUrl.searchParams.get('eventId')
    const includeStats = request.nextUrl.searchParams.get('includeStats') === '1'
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let rows: Array<{ id: string; field_values: Record<string, string | number>; added_by: string; event_id: string; created_at: string }>
    let count: number

    if (search && eventId) {
      // JSONB cast ilike is unsupported in PostgREST; fetch all for event and filter in memory
      const baseQuery = supabase
        .from('players')
        .select('id, field_values, added_by, event_id, created_at')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false })
      const { data: allData, error } = await baseQuery
      if (error) throw new Error(error.message)
      const searchLower = search.toLowerCase()
      const filtered = (allData ?? []).filter(p =>
        JSON.stringify(p.field_values).toLowerCase().includes(searchLower)
      )
      count = filtered.length
      rows = filtered.slice(from, to + 1) as typeof rows
    } else {
      let query = supabase
        .from('players')
        .select('id, field_values, added_by, event_id, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to)
      if (eventId) query = query.eq('event_id', eventId)
      const { data, count: c, error } = await query
      if (error) throw new Error(error.message)
      rows = (data ?? []) as typeof rows
      count = c ?? 0
    }

    const eventIds = [...new Set(rows.map(p => p.event_id))]
    const adderIds = [...new Set(rows.map(p => p.added_by))]

    const [eventsRes, addersRes] = await Promise.all([
      eventIds.length > 0
        ? supabase.from('events').select('id, name').in('id', eventIds)
        : Promise.resolve({ data: [] as Array<{ id: string; name: string }>, error: null }),
      adderIds.length > 0
        ? supabase.from('user').select('id, name').in('id', adderIds)
        : Promise.resolve({ data: [] as Array<{ id: string; name: string }>, error: null }),
    ])
    if (eventsRes.error) throw new Error(eventsRes.error.message)
    if (addersRes.error) throw new Error(addersRes.error.message)

    const eventMap = Object.fromEntries((eventsRes.data ?? []).map(e => [e.id, e.name]))
    const adderMap = Object.fromEntries((addersRes.data ?? []).map(a => [a.id, a.name]))
    const players = rows.map(p => ({
      ...p,
      event_name: eventMap[p.event_id] ?? 'Unknown',
      adder_name: adderMap[p.added_by] ?? 'Unknown',
    }))

    if (!includeStats) {
      return NextResponse.json({ players, total: count })
    }

    const [{ count: statsTotal }, { data: allPlayers }] = await Promise.all([
      supabase.from('players').select('*', { count: 'exact', head: true }),
      supabase.from('players').select('event_id'),
    ])

    const perEventCounts: Record<string, number> = {}
    for (const p of allPlayers ?? []) {
      perEventCounts[p.event_id] = (perEventCounts[p.event_id] ?? 0) + 1
    }

    return NextResponse.json({
      players,
      total: count ?? 0,
      statsTotal: statsTotal ?? 0,
      perEventCounts,
    })
  } catch (err) {
    console.error('GET /api/players:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const current = await getCurrentAdmin()
    if (!current) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { supabase, admin } = current

    const body = await request.json()

    if (Array.isArray(body.players)) {
      // Bulk insert
      const { players, eventId, eventName } = body as {
        players: Array<{ fieldValues: Record<string, string | number> }>
        eventId: string
        eventName: string
      }
      let count = 0
      for (const p of players) {
        const { error } = await supabase.from('players').insert({
          event_id: eventId, field_values: p.fieldValues, added_by: admin.id,
        })
        if (!error) count++
      }
      await logAction({ supabase, admin, action: 'UPLOAD', targetType: 'players', details: `Bulk uploaded ${count} players to event: ${eventName}`, ipAddress: getIpFromRequest(request) })
      return NextResponse.json({ count })
    }

    // Single insert
    const { eventId, fieldValues, eventName } = body as {
      eventId: string
      fieldValues: Record<string, string | number>
      eventName: string
    }
    const { error } = await supabase.from('players').insert({
      event_id: eventId, field_values: fieldValues, added_by: admin.id,
    })
    if (error) throw new Error(error.message)

    await logAction({ supabase, admin, action: 'CREATE', targetType: 'player', details: `Added player to event: ${eventName}`, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/players:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
