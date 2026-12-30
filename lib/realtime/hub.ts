import type { ClientOp, Payload, ServerMessage } from './types'

/**
 * In-memory pub/sub and presence, delivered over Server-Sent Events.
 * State lives in this Node process, so the app must run as a single replica
 * for live updates to reach everyone.
 */
interface Client {
  adminId: string
  send: (message: ServerMessage) => void
  close: () => void
  channels: Set<string>
}

interface Channel {
  members: Set<string>
  presence: Map<string, Payload>
}

class RealtimeHub {
  private clients = new Map<string, Client>()
  private channels = new Map<string, Channel>()

  connect(clientId: string, adminId: string, send: Client['send'], close: Client['close']) {
    this.clients.set(clientId, { adminId, send, close, channels: new Set() })
    send({ type: 'ready', clientId })
  }

  disconnect(clientId: string) {
    const client = this.clients.get(clientId)
    if (!client) return
    for (const name of [...client.channels]) this.leave(clientId, client, name)
    this.clients.delete(clientId)
  }

  /** Close every tab an admin has open, e.g. when they are disabled. */
  closeAdmin(adminId: string) {
    for (const client of [...this.clients.values()]) if (client.adminId === adminId) client.close()
  }

  owns(clientId: string, adminId: string) {
    return this.clients.get(clientId)?.adminId === adminId
  }

  handle(clientId: string, op: ClientOp) {
    const client = this.clients.get(clientId)
    if (!client) return
    if (op.op === 'subscribe') {
      const channel = this.channels.get(op.channel) ?? { members: new Set<string>(), presence: new Map<string, Payload>() }
      this.channels.set(op.channel, channel)
      channel.members.add(clientId)
      client.channels.add(op.channel)
      client.send({ type: 'subscribed', channel: op.channel })
      client.send(this.presenceMessage(op.channel, channel, []))
      return
    }

    const channel = this.channels.get(op.channel)
    if (!channel?.members.has(clientId)) return
    if (op.op === 'unsubscribe') this.leave(clientId, client, op.channel)
    else if (op.op === 'broadcast') this.broadcast(op.channel, op.event, op.payload, clientId)
    else if (op.op === 'track') {
      // The id always comes from the session, so nobody can appear as someone else.
      channel.presence.set(clientId, { ...op.payload, admin_id: client.adminId })
      this.syncPresence(op.channel, channel, [])
    } else this.untrack(clientId, op.channel, channel)
  }

  /** Send to every subscriber, except the client it came from. */
  broadcast(name: string, event: string, payload: Payload, exceptClientId?: string) {
    for (const id of this.channels.get(name)?.members ?? []) {
      if (id !== exceptClientId) this.clients.get(id)?.send({ type: 'broadcast', channel: name, event, payload })
    }
  }

  private leave(clientId: string, client: Client, name: string) {
    client.channels.delete(name)
    const channel = this.channels.get(name)
    if (!channel) return
    channel.members.delete(clientId)
    this.untrack(clientId, name, channel)
    if (channel.members.size === 0) this.channels.delete(name)
  }

  private untrack(clientId: string, name: string, channel: Channel) {
    const left = channel.presence.get(clientId)
    if (!left) return
    channel.presence.delete(clientId)
    this.syncPresence(name, channel, [left])
  }

  private presenceMessage(name: string, channel: Channel, left: Payload[]): ServerMessage {
    const state = Object.fromEntries([...channel.presence].map(([id, payload]) => [id, [payload]]))
    return { type: 'presence', channel: name, state, left }
  }

  private syncPresence(name: string, channel: Channel, left: Payload[]) {
    const message = this.presenceMessage(name, channel, left)
    for (const id of channel.members) this.clients.get(id)?.send(message)
  }
}

// Route handlers are bundled separately, so the shared instance has to live on globalThis.
const globalForHub = globalThis as typeof globalThis & { __realtimeHub?: RealtimeHub }
export const hub = (globalForHub.__realtimeHub ??= new RealtimeHub())
