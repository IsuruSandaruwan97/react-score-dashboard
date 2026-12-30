import type { ClientOp, Payload, ServerMessage } from './types'

/**
 * Browser side of live updates. Every channel in the tab shares one event
 * stream, because browsers allow only six HTTP/1.1 connections per site.
 */
export type ChannelStatus = 'SUBSCRIBED' | 'CLOSED'
type BroadcastHandler = (message: { payload: Payload }) => void
type LeaveHandler = (message: { leftPresences: Payload[] }) => void

const RETRY_MS = 5000

const channels = new Map<string, RealtimeChannel>()
let source: EventSource | null = null
let clientId: string | null = null
let outbox: ClientOp[] = []
let sending = false
let retryTimer: ReturnType<typeof setTimeout> | null = null

export class RealtimeChannel {
  private broadcastHandlers: { event: string; handler: BroadcastHandler }[] = []
  private syncHandlers: (() => void)[] = []
  private leaveHandlers: LeaveHandler[] = []
  private statusHandler: ((status: ChannelStatus) => void) | null = null
  private state: Record<string, Payload[]> = {}
  private tracked: Payload | null = null

  constructor(readonly name: string) {}

  onBroadcast(event: string, handler: BroadcastHandler): this {
    this.broadcastHandlers.push({ event, handler })
    return this
  }

  onPresenceSync(handler: () => void): this {
    this.syncHandlers.push(handler)
    return this
  }

  onPresenceLeave(handler: LeaveHandler): this {
    this.leaveHandlers.push(handler)
    return this
  }

  subscribe(onStatus?: (status: ChannelStatus) => void): this {
    this.statusHandler = onStatus ?? null
    channels.set(this.name, this)
    enqueue({ op: 'subscribe', channel: this.name })
    connect()
    return this
  }

  send(event: string, payload: Payload) {
    enqueue({ op: 'broadcast', channel: this.name, event, payload })
  }

  track(payload: Payload) {
    this.tracked = payload
    enqueue({ op: 'track', channel: this.name, payload })
  }

  untrack() {
    this.tracked = null
    enqueue({ op: 'untrack', channel: this.name })
  }

  presenceState<T>(): Record<string, T[]> {
    return this.state as Record<string, T[]>
  }

  unsubscribe() {
    if (channels.get(this.name) !== this) return
    channels.delete(this.name)
    enqueue({ op: 'unsubscribe', channel: this.name })
  }

  /** @internal */
  resubscribeOps(): ClientOp[] {
    const ops: ClientOp[] = [{ op: 'subscribe', channel: this.name }]
    if (this.tracked) ops.push({ op: 'track', channel: this.name, payload: this.tracked })
    return ops
  }

  /** @internal */
  setStatus(status: ChannelStatus) {
    this.statusHandler?.(status)
  }

  /** @internal */
  receive(message: ServerMessage) {
    if (message.type === 'subscribed') this.setStatus('SUBSCRIBED')
    else if (message.type === 'presence') {
      this.state = message.state
      this.syncHandlers.forEach(h => h())
      if (message.left.length) this.leaveHandlers.forEach(h => h({ leftPresences: message.left }))
    } else if (message.type === 'broadcast') {
      for (const { event, handler } of this.broadcastHandlers) {
        if (event === message.event) handler({ payload: message.payload })
      }
    }
  }
}

export function createChannel(name: string) {
  return new RealtimeChannel(name)
}

function connect() {
  if (source || retryTimer) return
  source = new EventSource('/api/realtime')
  source.onmessage = event => {
    const message = JSON.parse(event.data) as ServerMessage
    if (message.type === 'ready') {
      clientId = message.clientId
      // A new connection starts empty on the server, so restore everything.
      outbox = [...channels.values()].flatMap(c => c.resubscribeOps())
      void flush()
      return
    }
    channels.get(message.channel)?.receive(message)
  }
  source.onerror = () => {
    clientId = null
    channels.forEach(c => c.setStatus('CLOSED'))
    // The browser retries dropped connections itself, but gives up after an HTTP error.
    if (source?.readyState === EventSource.CLOSED) reconnectLater()
  }
}

function reconnectLater() {
  source?.close()
  source = null
  clientId = null
  if (retryTimer) return
  retryTimer = setTimeout(() => {
    retryTimer = null
    if (channels.size) connect()
  }, RETRY_MS)
}

function enqueue(op: ClientOp) {
  // While disconnected, nothing is queued: `ready` restores subscriptions and presence.
  if (!clientId) return
  outbox.push(op)
  void flush()
}

/** One request at a time keeps messages in order; anything queued meanwhile goes in the next batch. */
async function flush() {
  if (sending) return
  sending = true
  try {
    while (outbox.length && clientId) {
      const ops = outbox
      outbox = []
      const res = await fetch('/api/realtime', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, ops }),
      })
      if (!res.ok) reconnectLater()
    }
  } catch {
    // Offline: the event stream reports the drop and restores state on reconnect.
  } finally {
    sending = false
  }
}
