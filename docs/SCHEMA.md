# SCHEMA.md — Database Schema

All tables use UUID primary keys. All timestamps are timestamptz in UTC.
Row Level Security (RLS) is enabled on all tables.

---

## Tables

### admins
Stores all dashboard users (both Super Admin and Admin).

```sql
create table admins (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,
  full_name text not null,
  email text not null unique,
  role text not null check (role in ('super_admin', 'admin')),
  is_active boolean not null default true,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references admins(id)
);
```

`user_id` is the Better Auth user ID. `role` is either `super_admin` or `admin`.
`is_active = false` means the admin cannot log in.

---

### events

```sql
create table events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  banner_color text default '#c0392b',
  is_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid not null references admins(id)
);
```

`is_enabled = false` by default. Super Admin must explicitly enable.

---

### rounds

```sql
create table rounds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  order_index integer not null,
  is_enabled boolean not null default false,
  created_at timestamptz not null default now()
);
```

`order_index` determines display order within an event.
`is_enabled = false` by default. Super Admin must explicitly enable each round.

---

### scoring_criteria

```sql
create table scoring_criteria (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  name text not null,
  max_score integer,
  order_index integer not null,
  created_at timestamptz not null default now()
);
```

Each round has one or more criteria. Round total = sum of all criteria scores for a player.

---

### player_field_definitions

```sql
create table player_field_definitions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  field_name text not null,
  field_type text not null check (field_type in ('text', 'email', 'number', 'url')),
  is_required boolean not null default false,
  order_index integer not null,
  created_at timestamptz not null default now()
);
```

Defines which fields are collected per player for a given event. Dynamic per event.
Default fields inserted automatically on event creation: Full Name (text, required), Email (email, required), IGN (text, required).

---

### players

```sql
create table players (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  field_values jsonb not null default '{}',
  added_by uuid not null references admins(id),
  created_at timestamptz not null default now()
);
```

`field_values` is a JSONB map of field_name to value. Example:
`{ "Full Name": "Kasun Silva", "Email": "kasun@example.com", "IGN": "DiamondKing" }`

---

### scores

```sql
create table scores (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  criterion_id uuid not null references scoring_criteria(id) on delete cascade,
  score integer,
  updated_by uuid references admins(id),
  updated_at timestamptz not null default now(),
  unique(player_id, criterion_id)
);
```

One row per player per criterion. Use upsert when saving scores.

---

### score_locks

```sql
create table score_locks (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  criterion_id uuid not null references scoring_criteria(id) on delete cascade,
  locked_by uuid not null references admins(id),
  locked_by_name text not null,
  locked_at timestamptz not null default now(),
  unique(player_id, criterion_id)
);
```

Ephemeral. Tracks which admin is editing which score cell for field-level locking.
Delete the row when admin blurs the cell or disconnects.
Locks older than 60 seconds without a heartbeat are treated as stale and ignored.

---

### settings

```sql
create table settings (
  id uuid primary key default gen_random_uuid(),
  background_color text not null default '#1a0a0a',
  scoreboard_count integer not null default 5,
  scoreboard_title text not null default 'Top Players',
  updated_at timestamptz not null default now(),
  updated_by uuid references admins(id)
);
```

Single row only. Never insert more than one row. Use upsert on the fixed ID.

---

### audit_logs

```sql
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references admins(id),
  admin_name text not null,
  admin_role text not null,
  action text not null check (action in ('LOGIN','LOGOUT','CREATE','UPDATE','DELETE','ENABLE','DISABLE','UPLOAD','EXPORT')),
  target_type text,
  target_id uuid,
  details text not null,
  ip_address text,
  created_at timestamptz not null default now()
);
```

`admin_name` and `admin_role` are denormalized for log integrity.
See AUDIT.md for all log entry formats.

---

## Relationships Summary

```
events
  └── rounds (1:many)
       └── scoring_criteria (1:many)
  └── player_field_definitions (1:many)
  └── players (1:many)
       └── scores (1:many — one per criterion)

score_locks (ephemeral — one per active cell edit)
admins (creates and manages everything)
audit_logs (records every action)
settings (single row)
```

---

## Computed Values

Never store computed values. Always calculate on read:
- Round total for a player: SUM of scores where criterion belongs to the round
- Event total for a player: SUM across all rounds
- Rank: order players by total score descending within a round or event

---

## RLS Policy Summary

Authenticated + active admin:
- SELECT on all tables

Super Admin only:
- INSERT, UPDATE, DELETE on events, rounds, scoring_criteria, player_field_definitions, settings, admins
- DELETE on players
- SELECT all audit_logs

Admin:
- INSERT on players
- INSERT, UPDATE on scores
- SELECT only their own audit_logs
