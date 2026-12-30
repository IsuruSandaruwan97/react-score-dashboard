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
| Email | Nodemailer (any SMTP provider) |
| Package manager | pnpm |

---

## Prerequisites

- Node.js 20+
- pnpm (`npm i -g pnpm`)
- PostgreSQL 13 or newer
- An SMTP account, for admin invites and password resets
- (Optional) Google OAuth credentials for social login

---

## Demo Login

Set `SEED_DEMO=true` and choose a `DEMO_PASSWORD` (at least 8 characters `admin123 for demo accounts`), then deploy or run `pnpm db:migrate`. All demo accounts share that password.

| Name | Email | Role | Status |
|---|---|---|---|
| Alex Morgan | `alex.morgan@example.com` | Super Admin | Active |
| Priya Nair | `priya.nair@example.com` | Admin | Active |
| James Carter | `james.carter@example.com` | Admin | Active |
| Nina Keller | `nina.keller@example.com` | Admin | Disabled, cannot sign in |

If `DEMO_PASSWORD` is empty, a random password is generated and printed once in the deploy log. There is no default password.

| Demo event | What it shows |
|---|---|
| International Culinary Cup 2026 | A finished event, shown on the public winners page |
| World Photography Awards 2026 | Audience votes through the voting API |
| Global Innovation Challenge 2026 | Three judges and connected rounds, with scoring still in progress |
| Young Scientists World Fair 2027 | An upcoming event that is still disabled |

> **Demo accounts are real logins, including a Super Admin.** Before running real events, sign in with your own Super Admin, disable the demo accounts under **Admins**, and delete the demo events. Setting `SEED_DEMO=false` later does not remove them.

---

## Deploying to a VPS with Dokploy

The repository includes a `Dockerfile` and a `docker-compose.yml` with the app, PostgreSQL and volumes for the database and uploads.

1. In Dokploy, create a **Compose** service from this repository. The compose path is `docker-compose.yml`.
2. In the **Environment** tab, set:

   ```env
   BETTER_AUTH_URL=https://scores.example.com
   BETTER_AUTH_SECRET=
   POSTGRES_PASSWORD=

   SEED_EMAIL=you@example.com
   SEED_PASSWORD=
   SEED_NAME=Your Name

   SEED_DEMO=true
   DEMO_PASSWORD=
   ```

   Generate the secret with `openssl rand -base64 32` and the database password with `openssl rand -hex 24`.

3. In the **Domains** tab, add your domain for the service `app`, port `3000`, with HTTPS on. It must match `BETTER_AUTH_URL`.
4. Deploy. Migrations run on startup, and your Super Admin is created.
5. Sign in at `/login` with `SEED_EMAIL` and `SEED_PASSWORD`. You can then remove `SEED_PASSWORD` from the environment.

**Using a separate Dokploy database instead:** create a PostgreSQL service and an **Application** built from the `Dockerfile`. Set `DATABASE_URL` to the internal connection string, and mount a volume at `/app/uploads`.

**Good to know**

- Run one replica. Live updates are held in memory, so a second replica would not see them.
- Do not publish the database port. Permissions are enforced by the app, not the database.
- Back up both the `pgdata` and `uploads` volumes.
- Set `SEED_EMAIL` and `SEED_PASSWORD` before the first deploy. Public sign-up is closed, so there is no other way to create the first account.
- Changing `SEED_PASSWORD` later does not change an existing password. Use Settings → Security.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `BETTER_AUTH_URL` | Yes | Public URL of the app, without a trailing slash |
| `BETTER_AUTH_SECRET` | Yes | Random secret for sessions |
| `POSTGRES_PASSWORD` | With Compose | Password for the bundled database. Letters and digits only |
| `DATABASE_URL` | Without Compose | PostgreSQL connection string |
| `DATABASE_SSL` | No | `true` if the database requires TLS. Without Compose only |
| `SEED_EMAIL`, `SEED_PASSWORD`, `SEED_NAME` | First start | Your Super Admin account |
| `SEED_DEMO`, `DEMO_PASSWORD` | No | Demo content, see [Demo Login](#demo-login) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | For email | Admin invites and password resets |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No | Google sign-in for existing accounts |
| `EXTERNAL_API_KEY` | No | Key for the voting API |
| `UPLOAD_DIR` | No | Folder for uploaded images. The Docker image uses `/app/uploads` |

---

## Database

`db/migrations` is applied in filename order by `scripts/migrate.mjs`, and each file runs once.

| File | Description |
|---|---|
| `001_schema.sql` | All tables, indexes and leaderboard functions |
| `002_demo_data.mjs` | Demo users, events, scores and audit history. Only runs when `SEED_DEMO=true` |

Your own Super Admin is created by `scripts/migrate.mjs` from the `SEED_*` variables, so no personal login is stored in the repository.

`supabase/migrations` is the old Supabase schema. It is kept for reference and is not used.

---

## Running Locally

Use a new, empty PostgreSQL database.

```bash
# Install dependencies
pnpm install

# Create your settings file, then fill it in
cp env.sample .env.local

# Create the tables, your Super Admin and any demo content
pnpm db:migrate

# Start development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with your Super Admin or a [demo account](#demo-login).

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
| Invite / disable admin accounts | ✅ | ❌ |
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

The server checks every score: it must be a whole number from 0 to the criterion's maximum, in an enabled event and round.

### Judges
An event can have several judges. Each one scores every criterion, and the participant's score is the sum.

### Connected Rounds
Optionally, only the top N participants of a round advance to the next. Everyone tied at the cutoff advances.

### Admin Accounts
Public sign-up is closed. A Super Admin invites people by email, and the link is valid for 24 hours. Disabling an admin signs them out on every device immediately.

### Public Pages
- `/` shows the winners when a winners event is set and confetti is on. Otherwise it shows the scoreboard page
- `/scoreboard` shows a countdown, then the live streams
- `/winners` shows the final standings

### Voting API
An external system can send audience votes for an event. Enable it on the event page, and choose the round and criterion. Each call replaces the previous counts for the participants it names, and score = votes × the criterion's max score.

```bash
curl -X POST https://scores.example.com/api/external/scores \
  -H "X-API-Key: $EXTERNAL_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"event_id": "<event id>", "votes": {"Leila Haddad": 42}}'
```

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
├── Dockerfile
├── docker-compose.yml       # App + PostgreSQL, for Dokploy
├── env.sample
├── app/
│   ├── (auth)/              # Login, join (invites), forgot/reset password
│   ├── (dashboard)/         # Protected routes (shared layout: sidebar + topbar)
│   │   ├── dashboard/
│   │   ├── events/[id]/
│   │   │   ├── page.tsx     # Event detail
│   │   │   ├── edit/
│   │   │   └── scores/      # Score entry
│   │   ├── players/         # Participants
│   │   ├── admins/
│   │   ├── audit-log/
│   │   ├── settings/
│   │   └── profile/
│   ├── scoreboard/          # Public countdown and live streams
│   ├── winners/             # Public final standings
│   ├── uploads/             # Serves uploaded images
│   └── api/                 # API routes (auth, scores, audit, site-config, …)
├── components/
│   ├── ui/                  # Shared primitives (Toast, Skeleton, Pagination, …)
│   ├── layout/              # Sidebar, TopBar, RightPanel, GlobalPresenceRail
│   ├── auth/                # LoginClient
│   ├── events/
│   ├── scores/              # ScoreEntryClient
│   ├── players/             # Participants
│   ├── admins/
│   ├── settings/            # SettingsClient
│   └── …
├── hooks/
│   ├── usePresence.ts       # Cell locks + live cursor broadcast
│   └── useRealtimeScores.ts # Live score updates
├── lib/
│   ├── db/                  # Postgres pool and query builder
│   ├── realtime/            # Live update hub (server) and client
│   ├── storage.ts           # Uploaded images
│   ├── auth/                # Better Auth config + server helpers
│   ├── scores.ts            # Score validation
│   ├── audit.ts
│   └── theme.ts
├── types/
│   └── index.ts             # All shared TypeScript interfaces
├── db/
│   └── migrations/          # Schema and demo data
└── scripts/                 # Migration runner
```

---

## Scripts Reference

| Command | Description |
|---|---|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm db:migrate` | Apply new migrations create your Super Admin, and add demo content if enabled |
