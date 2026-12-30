import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { logAction, getIpFromRequest } from '@/lib/audit'

async function getAdmin(db: ReturnType<typeof getDb>, userId: string) {
  const { data } = await db.from('user').select('id, name, role').eq('id', userId).single()
  return data
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const admin = await getAdmin(db, session.user.id)
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { name, description, bannerColor, rounds, fields, roundsConnected, advanceCount, judges } = await request.json()

    const { error: evErr } = await db.from('events')
      .update({
        name,
        description: description || null,
        banner_color: bannerColor,
        rounds_connected: roundsConnected ?? false,
        connected_rounds_advance_count: roundsConnected ? (advanceCount ?? null) : null,
      })
      .eq('id', eventId)
    if (evErr) throw new Error(evErr.message)

    for (let i = 0; i < rounds.length; i++) {
      const r = rounds[i]
      let roundId: string | undefined = r.id
      if (roundId) {
        await db.from('rounds').update({ name: r.name, order_index: i }).eq('id', roundId)
      } else {
        const { data: newRound } = await db
          .from('rounds')
          .insert({ event_id: eventId, name: r.name, order_index: i, is_enabled: false })
          .select('id').single()
        roundId = newRound?.id
      }
      if (!roundId) continue

      for (let j = 0; j < r.criteria.length; j++) {
        const c = r.criteria[j]
        if (c.id) {
          await db.from('scoring_criteria')
            .update({ name: c.name, max_score: c.maxScore ? parseInt(c.maxScore) : null, order_index: j })
            .eq('id', c.id)
        } else {
          await db.from('scoring_criteria').insert({
            round_id: roundId, name: c.name,
            max_score: c.maxScore ? parseInt(c.maxScore) : null, order_index: j,
          })
        }
      }
    }

    for (let i = 0; i < fields.length; i++) {
      const f = fields[i]
      if (f.id) {
        await db.from('player_field_definitions')
          .update({ field_name: f.fieldName, field_type: f.fieldType, is_required: f.isRequired, is_primary: f.isPrimary ?? false, show_in_table: f.showInTable ?? true, is_sort_default: f.isSortDefault ?? false, sort_default_direction: f.sortDirection ?? 'asc', order_index: i })
          .eq('id', f.id)
      } else {
        await db.from('player_field_definitions').insert({
          event_id: eventId, field_name: f.fieldName,
          field_type: f.fieldType, is_required: f.isRequired, is_primary: f.isPrimary ?? false,
          show_in_table: f.showInTable ?? true,
          is_sort_default: f.isSortDefault ?? false, sort_default_direction: f.sortDirection ?? 'asc',
          order_index: i,
        })
      }
    }

    // Sync judges: delete removed, update/insert remaining
    const { data: existingJudges } = await db.from('event_judges').select('id').eq('event_id', eventId)
    const existingIds = new Set((existingJudges ?? []).map(j => j.id))
    const incomingIds = new Set(((judges ?? []) as { id?: string }[]).filter(j => j.id).map(j => j.id as string))
    for (const id of existingIds) {
      if (!incomingIds.has(id)) await db.from('event_judges').delete().eq('id', id)
    }
    for (let i = 0; i < ((judges ?? []) as { id?: string; name: string }[]).length; i++) {
      const j = (judges as { id?: string; name: string }[])[i]
      if (j.id) {
        await db.from('event_judges').update({ name: j.name, order_index: i }).eq('id', j.id)
      } else {
        await db.from('event_judges').insert({ event_id: eventId, name: j.name, order_index: i })
      }
    }

    await logAction({ db, admin, action: 'UPDATE', targetType: 'event', targetId: eventId, details: `Updated event: ${name}`, ipAddress: getIpFromRequest(request) })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PUT /api/events/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const admin = await getAdmin(db, session.user.id)
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: event } = await db.from('events').select('name').eq('id', eventId).single()
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })

    const { error } = await db.from('events').delete().eq('id', eventId)
    if (error) throw new Error(error.message)

    await logAction({
      db, admin, action: 'DELETE', targetType: 'event', targetId: eventId,
      details: `Permanently deleted event: ${event.name} (all participants, scores, and rounds removed)`,
      ipAddress: getIpFromRequest(request),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/events/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const admin = await getAdmin(db, session.user.id)
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { is_enabled, name } = await request.json()
    const { error } = await db.from('events').update({ is_enabled }).eq('id', eventId)
    if (error) throw new Error(error.message)

    await logAction({
      db, admin,
      action: is_enabled ? 'ENABLE' : 'DISABLE',
      targetType: 'event', targetId: eventId,
      details: `${is_enabled ? 'Enabled' : 'Disabled'} event: ${name}`,
      ipAddress: getIpFromRequest(request),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/events/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
