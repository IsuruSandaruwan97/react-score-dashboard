import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction } from '@/lib/audit'

export async function GET() {
  try {
    const supabase = createServiceClient()
    const { data, error } = await supabase.from('site_config').select('*').limit(1).single()
    if (error) throw new Error(error.message)
    return NextResponse.json({ siteConfig: data })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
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

    if (!admin || !admin.is_active || admin.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json() as {
      site_name?: string
      logo_char?: string
      logo_url?: string | null
      logo_width?: number
      logo_height?: number
      site_title?: string
      site_description?: string
      login_headline?: string
      login_subtext?: string
      cursor_tracking_enabled?: boolean
      scoreboard_theme?: string
      scoreboard_mode?: string
      scoreboard_start_iso?: string
      scoreboard_streams?: unknown
      scoreboard_created_at_ms?: number
      winners_event_id?: string | null
      winners_round_id?: string | null
      winners_count?: number
      winners_confetti?: boolean
      winners_show_points?: boolean
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString(), updated_by: admin.id }
    if (body.site_name !== undefined) updates.site_name = body.site_name.trim()
    if (body.logo_char !== undefined) updates.logo_char = body.logo_char.trim().slice(0, 2)
    if (body.logo_url !== undefined) updates.logo_url = body.logo_url
    if (body.logo_width !== undefined) updates.logo_width = Math.max(8, Math.min(200, Number(body.logo_width)))
    if (body.logo_height !== undefined) updates.logo_height = Math.max(8, Math.min(200, Number(body.logo_height)))
    if (body.site_title !== undefined) updates.site_title = body.site_title.trim()
    if (body.site_description !== undefined) updates.site_description = body.site_description.trim()
    if (body.login_headline !== undefined) updates.login_headline = body.login_headline.trim()
    if (body.login_subtext !== undefined) updates.login_subtext = body.login_subtext.trim()
    if (body.cursor_tracking_enabled !== undefined) updates.cursor_tracking_enabled = Boolean(body.cursor_tracking_enabled)
    if (body.scoreboard_theme !== undefined) updates.scoreboard_theme = body.scoreboard_theme
    if (body.scoreboard_mode !== undefined) updates.scoreboard_mode = body.scoreboard_mode
    if (body.scoreboard_start_iso !== undefined) updates.scoreboard_start_iso = body.scoreboard_start_iso
    if (body.scoreboard_streams !== undefined) updates.scoreboard_streams = body.scoreboard_streams
    if (body.scoreboard_created_at_ms !== undefined) updates.scoreboard_created_at_ms = Number(body.scoreboard_created_at_ms)
    if (body.winners_event_id !== undefined) updates.winners_event_id = body.winners_event_id || null
    if (body.winners_round_id !== undefined) updates.winners_round_id = body.winners_round_id || null
    if (body.winners_count !== undefined) updates.winners_count = Math.max(1, Math.min(100, Number(body.winners_count)))
    if (body.winners_confetti !== undefined) updates.winners_confetti = Boolean(body.winners_confetti)
    if (body.winners_show_points !== undefined) updates.winners_show_points = Boolean(body.winners_show_points)

    const { error } = await supabase.from('site_config').update(updates).neq('id', '00000000-0000-0000-0000-000000000000')
    if (error) throw new Error(error.message)

    const { data: updated } = await supabase.from('site_config').select('*').limit(1).single()

    await logAction({
      supabase,
      admin,
      action: 'UPDATE',
      targetType: 'site_config',
      details: `Updated site config: ${Object.keys(updates).filter(k => k !== 'updated_at' && k !== 'updated_by').join(', ')}`,
    })

    return NextResponse.json({ siteConfig: updated })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
