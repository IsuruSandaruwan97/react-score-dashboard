import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { hub } from '@/lib/realtime/hub'
import type { ClientOp } from '@/lib/realtime/types'

export const dynamic = 'force-dynamic'

const HEARTBEAT_MS = 20_000

/** Event stream: one per browser tab, carrying every channel the tab subscribes to. */
export async function GET(request: NextRequest) {
  const adminId = (await getActiveSession())?.user.id
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const clientId = crypto.randomUUID()
  const encoder = new TextEncoder()
  let close = () => {}

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (text: string) => {
        try {
          controller.enqueue(encoder.encode(text))
        } catch {
          close()
        }
      }
      // Keeps proxies from closing an idle connection.
      const heartbeat = setInterval(() => write(': ping\n\n'), HEARTBEAT_MS)
      close = () => {
        close = () => {}
        clearInterval(heartbeat)
        hub.disconnect(clientId)
        try { controller.close() } catch { /* already closed */ }
      }
      request.signal.addEventListener('abort', () => close())
      hub.connect(clientId, adminId, message => write(`data: ${JSON.stringify(message)}\n\n`), () => close())
    },
    cancel() {
      close()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}

export async function POST(request: NextRequest) {
  const adminId = (await getActiveSession())?.user.id
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null) as { clientId?: string; ops?: ClientOp[] } | null
  if (!body?.clientId || !Array.isArray(body.ops)) {
    return NextResponse.json({ error: 'clientId and ops are required' }, { status: 400 })
  }
  // Unknown after a server restart: the tab reconnects and subscribes again.
  if (!hub.owns(body.clientId, adminId)) return NextResponse.json({ error: 'Unknown client' }, { status: 409 })

  for (const op of body.ops) hub.handle(body.clientId, op)
  return NextResponse.json({ ok: true })
}
