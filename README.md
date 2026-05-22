# BLOCKBOARD

An admin dashboard for running Minecraft team events — multi-round scoring, real-time leaderboards, field-level editing locks, and a full audit trail.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Auth | Better Auth (email/password + Google OAuth) |
| Database | Supabase (PostgreSQL + RLS) |
| Realtime | Supabase Realtime (Broadcast + Presence) |
| Styling | Tailwind CSS v4 + custom CSS variables |
| Excel | SheetJS (xlsx) |
| Email | Nodemailer (Brevo SMTP) |
| Package manager | pnpm |

---

## Prerequisites

- Node.js 20+
- pnpm (`npm i -g pnpm`)
- A [Supabase](https://supabase.com) project (free tier works)
- (Optional) Google OAuth credentials for social login
- (Optional) Brevo SMTP account for password-reset emails

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Supabase — get these from your project's API settings
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...        # server-side only, never expose to client

# App URL (used for OAuth callbacks)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Direct PostgreSQL connection (used by migration scripts)
DATABASE_URL=postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres

# Better Auth
BETTER_AUTH_SECRET=your-random-secret   # generate with: openssl rand -base64 32
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth (optional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# SMTP for password reset emails (optional — Brevo example shown)
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-brevo-smtp-user
SMTP_PASS=your-brevo-smtp-key
SMTP_FROM=BLOCKBOARD <noreply@yourdomain.com>

# Scoreboard panel — number of top players shown in the live right rail
NEXT_PUBLIC_SCOREBOARD_N=5
```

> `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security. It is used exclusively in Next.js API routes (server-side) and must never be imported into client components.

---

## Database Setup

Run these scripts in order. Each requires the environment variables above to be loaded.

```bash
# 1. Run Better Auth schema (creates the `user` table)
pnpm db:auth

# 2. Run all numbered SQL migrations in supabase/migrations/
pnpm db:migrate

# 3. Seed the first Super Admin account
pnpm db:seed-admin
```

### Migrations

| File | Description |
|---|---|
| `001_tables.sql` | All core tables: events, rounds, scoring_criteria, player_field_definitions, players, scores, score_locks, settings, audit_logs |
| `002_rls.sql` | Row Level Security policies and helper functions |
| `003_functions.sql` | PostgreSQL functions: leaderboard, round/event totals, stale lock cleanup |
| `004_realtime.sql` | Enables Supabase Realtime publication on scores, score_locks, settings |
| `005_seed.sql` | Default settings row |
| `006_merge_admins.sql` | Merges legacy admins table into Better Auth user table |
| `007_user_background_color.sql` | Per-user theme preference column |
| `008_site_config.sql` | Global site config table (name, logo, title, description) |
| `009_site_config_logo.sql` | Logo image upload support + Supabase Storage bucket |
| `010_site_config_login.sql` | Editable login page headline and subtext |
| `011_site_config_cursor.sql` | Toggle for live cursor tracking feature |

---

## Running the Project

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the Super Admin credentials you seeded.

---

## Roles

| Capability | Super Admin | Admin |
|---|---|---|
| Create / edit / delete events | ✅ | ❌ |
| Enable / disable events and rounds | ✅ | ❌ |
| Manage scoring criteria and player fields | ✅ | ❌ |
| Add players (bulk upload via Excel) | ✅ | ✅ |
| Enter and edit scores | ✅ | ✅ |
| Export scores to Excel | ✅ | ❌ |
| Create / deactivate admin accounts | ✅ | ❌ |
| View full audit log | ✅ | ❌ |
| Edit site config and appearance | ✅ | ❌ |
| Personal appearance settings | ✅ | ✅ |
| Change own password | ✅ | ✅ |

---

## Features

### Events and Rounds
Events and rounds are **disabled by default**. A Super Admin must explicitly enable them before admins can view or score them. Each event has its own set of player field definitions (e.g. IGN, Full Name, Team) and rounds, each with their own scoring criteria and optional max scores.

### Score Entry
The score entry grid supports concurrent editing with field-level locks — if Admin A is editing a cell, Admin B sees it locked with Admin A's name. Locks are backed by both Supabase Presence (real-time) and a `score_locks` database table (fallback for reconnects). Scores are broadcast instantly to all connected clients via Supabase Realtime.

### Live Cursor Tracking
When enabled by a Super Admin (Settings → Site Config), each admin's mouse cursor is broadcast to other admins on the score entry page in real time, Figma-style. Uses Supabase Broadcast (not Presence) for low-latency fire-and-forget updates. Disabled by default.

### Audit Log
Every significant action is recorded: logins, score edits, event changes, admin management, and password changes. Super Admins see all entries; Admins see only their own. The log is searchable and filterable by action type, role, and date range.

### Site Config
Super Admins can customize the dashboard branding from Settings → Site Config:
- Site name and logo (image upload or single character fallback)
- HTML `<title>` and meta description
- Login page headline and subtext
- Toggle for live cursor tracking

### Per-User Theming
Each admin can choose their own dashboard background colour from a set of presets. The preference is stored per user in the database and applied on login.

---

## Project Structure

```
├── app/
│   ├── (auth)/              # Login, forgot/reset password
│   ├── (dashboard)/         # Protected routes (shared layout: sidebar + topbar)
│   │   ├── dashboard/
│   │   ├── events/[id]/
│   │   │   ├── page.tsx     # Event detail
│   │   │   ├── edit/
│   │   │   └── scores/      # Score entry
│   │   ├── players/
│   │   ├── admins/
│   │   ├── audit-log/
│   │   ├── settings/
│   │   └── profile/
│   └── api/                 # API routes (auth, scores, audit, site-config, …)
├── components/
│   ├── ui/                  # Shared primitives (Toast, Skeleton, Pagination, …)
│   ├── layout/              # Sidebar, TopBar, RightPanel, GlobalPresenceRail
│   ├── auth/                # LoginClient
│   ├── events/
│   ├── scores/              # ScoreEntryClient
│   ├── players/
│   ├── admins/
│   ├── settings/            # SettingsClient
│   └── …
├── hooks/
│   ├── usePresence.ts       # Cell locks + live cursor broadcast
│   └── useRealtimeScores.ts # Live score updates via Broadcast
├── lib/
│   ├── supabase/            # client.ts (browser), server.ts (service role)
│   ├── auth/                # Better Auth config + server helpers
│   ├── audit.ts
│   └── theme.ts
├── types/
│   └── index.ts             # All shared TypeScript interfaces
├── supabase/
│   └── migrations/          # Sequential SQL files (001 → 011)
└── scripts/                 # DB migration and seed scripts
```

---

## Supabase Realtime Setup

In your Supabase dashboard, ensure Realtime is enabled for the following tables:

- `scores`
- `score_locks`
- `settings`

Go to **Database → Replication** and add these tables to the `supabase_realtime` publication. The `004_realtime.sql` migration attempts this automatically.

Also enable **Broadcast** and **Presence** under **Realtime → Configuration** (enabled by default on newer Supabase projects).

---

## Supabase Storage Setup

Two public storage buckets are required. Create them in your Supabase dashboard under **Storage → New bucket**:

| Bucket name | Public | Used for |
|---|---|---|
| `logos` | ✅ Yes | Site logo uploaded via Settings → Site Config |
| `avatars` | ✅ Yes | Admin profile pictures uploaded via Profile or Settings → Account |

Both buckets must be set to **public** so the uploaded image URLs are accessible without authentication.

> Both buckets are created automatically when you run `pnpm db:migrate` — `logos` via `009_site_config_logo.sql` and `avatars` via `015_avatars_bucket.sql`.

---

## Deployment

The app is a standard Next.js application and deploys to any platform that supports Node.js (Vercel, Railway, Render, etc.).

**Checklist before deploying:**

1. Set all environment variables in your hosting platform
2. Set `NEXT_PUBLIC_APP_URL` to your production domain
3. Add your production domain to the Google OAuth allowed redirect URIs (if using Google login)
4. Run all database migrations against your production Supabase project
5. Seed the Super Admin account (`pnpm db:seed-admin`)
6. In `next.config.ts`, update `serverActions.allowedOrigins` with your production domain

---

## Scripts Reference

| Command | Description |
|---|---|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm db:auth` | Create Better Auth schema in the database |
| `pnpm db:migrate` | Run all SQL migration files in order |
| `pnpm db:seed-admin` | Create the initial Super Admin user |
| `pnpm db:sync-admins` | Sync any manually created DB users into Better Auth |
