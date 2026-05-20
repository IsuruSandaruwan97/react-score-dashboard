# AUDIT.md — Audit Logging

## Overview

Every action in the system must be recorded in the `audit_logs` table.
Logging starts from the first login attempt.

Use the audit helper in `lib/audit.ts` for all logging. Never write to `audit_logs` directly from components.

---

## Audit Helper

```ts
// lib/audit.ts

export async function logAction({
  supabase,
  admin,
  action,
  targetType,
  targetId,
  details,
  ipAddress,
}: {
  supabase: SupabaseClient
  admin: Admin
  action: AuditAction
  targetType?: string
  targetId?: string
  details: string
  ipAddress?: string
}): Promise<void>
```

Call this after every successful action. On failure, log the failure too.

---

## Action Types

```ts
type AuditAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'ENABLE'
  | 'DISABLE'
  | 'UPLOAD'
  | 'EXPORT'
```

---

## Log Entry Formats

All `details` strings use this format: verb + subject + context.

### Authentication

| Action | Target Type | Details |
|--------|------------|---------|
| LOGIN | — | "Logged in successfully" |
| LOGIN | — | "Failed login attempt for [email]" (admin_id may be null) |
| LOGOUT | — | "Logged out" |

---

### Events

| Action | Target Type | Details |
|--------|------------|---------|
| CREATE | event | "Created event: [Event Name]" |
| UPDATE | event | "Updated event: [Event Name]" |
| DELETE | event | "Deleted event: [Event Name]" |
| ENABLE | event | "Enabled event: [Event Name]" |
| DISABLE | event | "Disabled event: [Event Name]" |

---

### Rounds

| Action | Target Type | Details |
|--------|------------|---------|
| ENABLE | round | "Enabled round: [Round Name] in [Event Name]" |
| DISABLE | round | "Disabled round: [Round Name] in [Event Name]" |
| UPDATE | round | "Updated scoring criteria for round: [Round Name] in [Event Name]" |

---

### Players

| Action | Target Type | Details |
|--------|------------|---------|
| CREATE | player | "Added player [IGN] to [Event Name]" |
| UPDATE | player | "Updated player [IGN] in [Event Name]" |
| DELETE | player | "Deleted player [IGN] from [Event Name]" |
| UPLOAD | player | "Bulk uploaded [N] players to [Event Name]" |

IGN is taken from the player's `field_values.IGN`. If no IGN field, use player ID.

---

### Scores

| Action | Target Type | Details |
|--------|------------|---------|
| UPDATE | score | "Updated score for [IGN] — [Criterion Name]: [Score] in [Round Name], [Event Name]" |

---

### Admins

| Action | Target Type | Details |
|--------|------------|---------|
| CREATE | admin | "Created admin account for [Full Name] ([Email])" |
| UPDATE | admin | "Updated admin: [Full Name]" |
| ENABLE | admin | "Enabled admin: [Full Name]" |
| DISABLE | admin | "Disabled admin: [Full Name]" |
| UPDATE | admin | "Reset password for admin: [Full Name]" |

---

### Settings

| Action | Target Type | Details |
|--------|------------|---------|
| UPDATE | settings | "Updated background color to [hex]" |
| UPDATE | settings | "Updated scoreboard count to [N]" |
| UPDATE | settings | "Updated scoreboard title to [title]" |

---

### Exports

| Action | Target Type | Details |
|--------|------------|---------|
| EXPORT | event | "Exported scores for [Event Name]" |
| EXPORT | audit_log | "Exported audit log" |

---

## Where to Call logAction

Call `logAction` in:
- API route handlers (after DB operation succeeds)
- Server Actions (after DB operation succeeds)
- Auth callbacks (login/logout)

Never call from client components directly.

---

## IP Address

Get IP from request headers in API routes:
```ts
const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? 'unknown'
```

---

## Filtering in UI

The Audit Log page supports filtering by:
- Free text search (searches `details`, `admin_name`)
- Action type (single select from action type list)
- Role (super_admin or admin)
- Date range (start and end date)

All filters are applied as Supabase query conditions.
Audit log is read-only — no editing or deletion of log entries ever.

---

## Retention

Audit logs are never deleted. All entries are permanent.
