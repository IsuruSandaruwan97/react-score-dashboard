import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction } from '@/lib/audit'
import type { AuditAction } from '@/types'

export async function GET(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user')
      .select('id, name, role, is_active')
      .eq('id', session.user.id)
      .single()

    if (!admin || !admin.is_active) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const page = Math.max(parseInt(request.nextUrl.searchParams.get('page') ?? '1', 10) || 1, 1)
    const pageSize = Math.max(parseInt(request.nextUrl.searchParams.get('pageSize') ?? '50', 10) || 50, 1)
    const search = (request.nextUrl.searchParams.get('search') ?? '').trim()
    const action = (request.nextUrl.searchParams.get('action') ?? '').trim()
    const role = (request.nextUrl.searchParams.get('role') ?? '').trim()
    const startDate = (request.nextUrl.searchParams.get('startDate') ?? '').trim()
    const endDate = (request.nextUrl.searchParams.get('endDate') ?? '').trim()
    const includeStats = request.nextUrl.searchParams.get('includeStats') === '1'
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let query = supabase
      .from('audit_logs')
      .select('*', { count: 'exact' })

    if (admin.role !== 'super_admin') query = query.eq('admin_id', admin.id)
    if (search) query = query.or(`details.ilike.%${search}%,admin_name.ilike.%${search}%`)
    if (action) query = query.eq('action', action)
    if (role) query = query.eq('admin_role', role)
    if (startDate) query = query.gte('created_at', new Date(startDate).toISOString())
    if (endDate) query = query.lte('created_at', new Date(`${endDate}T23:59:59.999Z`).toISOString())

    query = query.order('created_at', { ascending: false }).range(from, to)

    const { data: logs, count: total, error } = await query
    if (error) throw new Error(error.message)

    if (!includeStats) {
      return NextResponse.json({ logs: logs ?? [], total: total ?? 0 })
    }

    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
    const day = now.getDay()
    const diffToMonday = (day + 6) % 7
    const weekStartDate = new Date(now)
    weekStartDate.setDate(now.getDate() - diffToMonday)
    weekStartDate.setHours(0, 0, 0, 0)
    const weekStart = weekStartDate.toISOString()

    let todayQuery = supabase.from('audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', todayStart)
    let weekQuery = supabase.from('audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', weekStart)
    let actionsQuery = supabase.from('audit_logs').select('action')
    if (admin.role !== 'super_admin') {
      todayQuery = todayQuery.eq('admin_id', admin.id)
      weekQuery = weekQuery.eq('admin_id', admin.id)
      actionsQuery = actionsQuery.eq('admin_id', admin.id)
    }

    const [{ count: todayCount }, { count: weekCount }, { data: actionRows }] = await Promise.all([
      todayQuery,
      weekQuery,
      actionsQuery,
    ])

    const actionCounts: Record<string, number> = {}
    for (const row of actionRows ?? []) {
      actionCounts[row.action] = (actionCounts[row.action] ?? 0) + 1
    }

    return NextResponse.json({
      logs: logs ?? [],
      total: total ?? 0,
      todayCount: todayCount ?? 0,
      weekCount: weekCount ?? 0,
      actionCounts,
    })
  } catch (err) {
    console.error('GET /api/audit:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user')
      .select('id, name, role')
      .eq('id', session.user.id)
      .single()

    if (!admin) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
    }

    const body = await request.json()
    const { action, targetType, targetId, details } = body as {
      action: AuditAction
      targetType?: string
      targetId?: string
      details: string
    }

    const ip =
      request.headers.get('x-forwarded-for') ??
      request.headers.get('x-real-ip') ??
      'unknown'

    await logAction({
      supabase,
      admin,
      action,
      targetType,
      targetId,
      details,
      ipAddress: ip,
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
