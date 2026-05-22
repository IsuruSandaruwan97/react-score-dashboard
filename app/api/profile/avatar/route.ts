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
      .from('user').select('id, is_active').eq('id', session.user.id).single()
    if (!admin || !admin.is_active) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'File must be an image' }, { status: 400 })
    if (file.size > 2 * 1024 * 1024) return NextResponse.json({ error: 'File must be under 2MB' }, { status: 400 })

    const ext = file.name.split('.').pop() ?? 'png'
    const path = `avatars/${admin.id}-${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    // Delete all previous avatars for this admin before uploading the new one
    const { data: existing } = await supabase.storage.from('avatars').list('avatars', { search: admin.id })
    if (existing && existing.length > 0) {
      await supabase.storage.from('avatars').remove(existing.map(f => `avatars/${f.name}`))
    }

    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(path, buffer, { contentType: file.type })

    if (uploadErr) throw new Error(uploadErr.message)

    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)

    await supabase.from('user').update({ avatar_url: publicUrl }).eq('id', admin.id)

    return NextResponse.json({ url: publicUrl })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Upload failed' }, { status: 500 })
  }
}
