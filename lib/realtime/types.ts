export type Payload = object

/** Client → server. Sent in batches to POST /api/realtime. */
export type ClientOp =
  | { op: 'subscribe' | 'unsubscribe' | 'untrack'; channel: string }
  | { op: 'track'; channel: string; payload: Payload }
  | { op: 'broadcast'; channel: string; event: string; payload: Payload }

/** Server → client. Sent over the GET /api/realtime event stream. */
export type ServerMessage =
  | { type: 'ready'; clientId: string }
  | { type: 'subscribed'; channel: string }
  | { type: 'presence'; channel: string; state: Record<string, Payload[]>; left: Payload[] }
  | { type: 'broadcast'; channel: string; event: string; payload: Payload }
