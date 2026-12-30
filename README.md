# BLOCKBOARD

An admin dashboard for running competitions and team events — multi-round scoring, real-time leaderboards, field-level editing locks, and a full audit trail.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Auth | Better Auth (email/password + Google OAuth) |
| Database | PostgreSQL |
| Realtime | Server-Sent Events, built into the app |
| Styling | Tailwind CSS v4 + custom CSS variables |
| Uploads | Local disk (Docker volume) |
| Excel | SheetJS (xlsx) |
| Email | Nodemailer (Brevo SMTP) |
| Package manager | pnpm |

---

## Prerequisites

- Node.js 20+
- pnpm (`npm i -g pnpm`)
- PostgreSQL 13 or newer
- (Optional) Google OAuth credentials for social login
- (Optional) Brevo SMTP account for password-reset emails

---

## Deploying to a VPS with Dokploy

The repository includes a `Dockerfile` and a `docker-compose.yml` with the app, PostgreSQL and volumes for the database and uploads.

1. In Dokploy, create a **Compose** service from this repository. The compose path is `docker-compose.yml`.
2. In the **Environment** tab, set:

   ```env
   BETTER_AUTH_URL=https://scores.example.com
   BETTER_AUTH_SECRET=        # openssl rand -base64 32
   POSTGRES_PASSWORD=         # openssl rand -hex 24
   SEED_EMAIL=                # your Super Admin login
   SEED_PASSWORD=             # at least 8 characters
   SEED_DEMO=true             # optional demo content
   DEMO_PASSWORD=             # optional; generated and logged if empty
   ```

3. In the **Domains** tab, add your domain for the service `app`, port `3000`, with HTTPS on. It must match `BETTER_AUTH_URL`.
4. Deploy. Migrations and the first Super Admin are created on startup.

See `env.sample` for the optional variables. SMTP is required for admin invites and password resets.

**Using a separate Dokploy database instead:** create a PostgreSQL service and an **Application** built from the `Dockerfile`. Set `DATABASE_URL` to the internal connection string, and mount a volume at `/app/uploads`.

**Good to know**

- Run one replica. Live updates are held in memory, so a second replica would not see them.
- Do not publish the database port. Permissions are enforced by the app, not the database.
- Back up both the `pgdata` and `uploads` volumes.

## Database

`db/migrations` is applied in filename order by `scripts/migrate.mjs`, and each file runs once.

| File | Description |
|---|---|
| `001_schema.sql` | All tables, indexes and leaderboard functions |
| `002_demo_data.mjs` | Demo users, events, scores and audit history. Only runs when `SEED_DEMO=true` |

The demo adds four events that cover a finished event with winners, audience voting, connected rounds with judges, and an upcoming disabled event. Sign in as `alex.morgan@example.com` (Super Admin) or `priya.nair@example.com` (Admin) with the demo password. Demo accounts are real logins, so disable them before using the site for real events.

`supabase/migrations` is the old Supabase schema. It is kept for reference and is not used.

## Running the Project

```bash
# Install dependencies
pnpm install

# Copy env.sample to .env.local, fill it in, then create the tables
pnpm db:migrate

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
| Manage scoring criteria and participant fields | ✅ | ❌ |
| Add participants (bulk upload via Excel) | ✅ | ✅ |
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
Events and rounds are **disabled by default**. A Super Admin must explicitly enable them before admins can view or score them. Each event has its own set of participant field definitions (e.g. Display Name, Full Name, Team) and rounds, each with their own scoring criteria and optional max scores.

### Score Entry
The score entry grid supports concurrent editing with field-level locks — if Admin A is editing a cell, Admin B sees it locked with Admin A's name. Locks are backed by both live presence and a `score_locks` database table (fallback for reconnects). Scores are broadcast instantly to all connected clients as they are saved.

### Live Cursor Tracking
When enabled by a Super Admin (Settings → Site Config), each admin's mouse cursor is broadcast to other admins on the score entry page in real time, Figma-style. Disabled by default.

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
│   ├── db/                  # Postgres pool and query builder
│   ├── realtime/            # Live update hub (server) and client
│   ├── storage.ts           # Uploaded images
│   ├── auth/                # Better Auth config + server helpers
│   ├── audit.ts
│   └── theme.ts
├── types/
│   └── index.ts             # All shared TypeScript interfaces
├── db/
│   └── migrations/          # Schema and demo data
└── scripts/                 # DB migration and seed scripts
```

---

## Scripts Reference

| Command | Description |
|---|---|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm db:migrate` | Apply new migrations and create the first Super Admin |
