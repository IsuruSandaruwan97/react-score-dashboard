# REALTIME.md — Realtime & Presence Implementation

## Overview

Two Supabase Realtime features are used:

1. **Broadcast** — pushing score updates to all connected clients instantly
2. **Presence** — tracking which admins are online and which cell each admin is editing

---

## Channels

### Channel 1 — Score Updates

**Channel name:** `scores:[event_id]:[round_id]`

Used on the Score Entry screen. All admins viewing the same round subscribe to this channel.

**When a score is saved:**
1. Save the score to the `scores` table via upsert
2. Broadcast a message to the channel:

```json
{
  "type": "SCORE_UPDATE",
  "player_id": "uuid",
  "criterion_id": "uuid",
  "score": 85,
  "updated_by": "admin_name"
}
```

**On receiving a SCORE_UPDATE broadcast:**
- Update the score cell value in local state instantly (no re-fetch)
- Play a brief flash animation on the updated cell
- Recalculate the player's row total

---

### Channel 2 — Admin Presence (Score Entry)

**Channel name:** `presence:scores:[event_id]:[round_id]`

Used to show which admin is editing which cell, and to enforce field-level locking.

**On mount (admin joins the score entry screen):**
```js
channel.track({
  admin_id: 'uuid',
  admin_name: 'John Admin',
  editing_player_id: null,
  editing_criterion_id: null
})
```

**When admin focuses a score cell:**
```js
channel.track({
  admin_id: 'uuid',
  admin_name: 'John Admin',
  editing_player_id: 'player-uuid',
  editing_criterion_id: 'criterion-uuid'
})
```

**When admin blurs or saves a cell:**
```js
channel.track({
  admin_id: 'uuid',
  admin_name: 'John Admin',
  editing_player_id: null,
  editing_criterion_id: null
})
```

**On presence sync:**
- Build a map of `{ "player_id:criterion_id": admin_name }` from all presence states
- Any cell in this map that is NOT owned by the current admin is LOCKED
- Locked cells show: lock icon + "[Admin Name] is editing..." label
- Locked cells cannot be clicked or edited

**On unmount:**
- Call `channel.untrack()` to remove presence
- Channel is unsubscribed

---

### Channel 3 — Global Admin Presence (Dashboard + Right Panel)

**Channel name:** `presence:global`

Used to show which admins are online sitewide and which event they are in.

**On any authenticated page mount:**
```js
channel.track({
  admin_id: 'uuid',
  admin_name: 'John Admin',
  admin_role: 'admin',
  current_event_id: null,   -- or the event ID if on event detail/score page
  current_event_name: null
})
```

**On presence sync:**
- Display the online admin list in the right panel on Dashboard and Event Detail screens
- Show green dot for online, gray dot for offline (not in presence)
- Show "In [Event Name]" if admin has current_event_id set

---

## Hooks

### useRealtimeScores

```ts
// hooks/useRealtimeScores.ts
// Subscribes to score broadcasts for a given event + round
// Returns: { scores, updateScore }
// Handles: receiving broadcasts, updating local state, flash animations
```

Inputs: `eventId: string`, `roundId: string`
Returns:
- `scores`: map of `player_id:criterion_id` → score value
- `updateScore(playerId, criterionId, score)`: saves to DB and broadcasts

---

### usePresence

```ts
// hooks/usePresence.ts
// Manages admin presence for the score entry screen
// Returns: { lockedCells, setEditing, clearEditing, onlineAdmins }
```

Inputs: `eventId: string`, `roundId: string`, `currentAdmin: Admin`
Returns:
- `lockedCells`: map of `player_id:criterion_id` → admin_name (excludes current admin's locks)
- `setEditing(playerId, criterionId)`: call when admin focuses a cell
- `clearEditing()`: call when admin blurs a cell
- `onlineAdmins`: list of all admins currently on this score screen

---

### useGlobalPresence

```ts
// hooks/useGlobalPresence.ts
// Tracks current admin in global presence channel
// Used in the dashboard layout to always show online status
```

---

## Score Entry — Full Flow

1. Admin opens score entry for Round 1
2. Subscribe to `scores:[event_id]:[round_id]` broadcast channel
3. Subscribe to `presence:scores:[event_id]:[round_id]` presence channel
4. Track presence with `editing_player_id: null`
5. Fetch initial scores from DB (paginated)
6. Render score grid

When admin clicks a cell:
7. Check if cell is in `lockedCells` map → if yes, do nothing (show tooltip)
8. If not locked, focus the input
9. Call `setEditing(playerId, criterionId)` → updates presence
10. Show input with current value

When admin blurs or presses Enter:
11. Validate value (0 to max_score)
12. Call `updateScore(playerId, criterionId, value)`
13. Upsert score to `scores` table
14. Broadcast SCORE_UPDATE to channel
15. Call `clearEditing()` → clears presence
16. Update local state immediately (optimistic)

When broadcast received from another admin:
17. Update local score map
18. Flash animation on that cell
19. Recalculate row total

---

## Score Locking — Database Fallback

In addition to Realtime presence, write lock state to `score_locks` table as a fallback
for reconnection scenarios:

- On cell focus: upsert `score_locks` row
- On cell blur/save: delete `score_locks` row
- On page load: read existing `score_locks` and merge with presence state
- Treat locks older than 60 seconds as stale (ignore them)

---

## Connection Handling

- On realtime disconnect: show a subtle "Reconnecting..." banner
- On reconnect: re-fetch scores from DB to sync any missed updates
- On tab/window close: `beforeunload` event → `channel.untrack()`

---

## Important Rules

- Never rely solely on realtime for data correctness — always save to DB first
- Optimistic updates are fine for UX but always verify against DB on reconnect
- Never broadcast from the client without first saving to DB
- The `score_locks` table is the source of truth for locks, presence is the UX layer
