import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { logAction } from '@/lib/audit'

export async function POST(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()
    const { data: admin } = await db
      .from('user')
      .select('id, name, role, email')
      .eq('id', session.user.id)
      .single()

    if (!admin) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
    }

    const ip =
      request.headers.get('x-forwarded-for') ??
      request.headers.get('x-real-ip') ??
      'unknown'

    await logAction({
      db,
      admin,
      action: 'LOGIN',
      details: `Successful login for ${admin.name} (${admin.email})`,
      ipAddress: ip,
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
