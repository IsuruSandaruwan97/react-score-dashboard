import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { imageExtension, MAX_UPLOAD_BYTES, removeUploads, saveUpload } from '@/lib/storage'
import { getDb } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
      .from('user').select('id, is_active').eq('id', session.user.id).single()
    if (!admin || !admin.is_active) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    const ext = imageExtension(file.type)
    if (!ext || ext === 'svg') return NextResponse.json({ error: 'File must be a JPG, PNG, GIF or WebP image' }, { status: 400 })
    if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: 'File must be under 2MB' }, { status: 400 })

    const filename = `${admin.id}-${Date.now()}.${ext}`
    const publicUrl = await saveUpload('avatars', filename, Buffer.from(await file.arrayBuffer()))

    await db.from('user').update({ avatar_url: publicUrl }).eq('id', admin.id)
    await removeUploads('avatars', admin.id, filename)

    return NextResponse.json({ url: publicUrl })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Upload failed' }, { status: 500 })
  }
}
