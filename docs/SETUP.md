# SETUP.md — Project Setup & Conventions

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14+ (App Router) |
| Language | TypeScript (strict) |
| Auth | Better Auth |
| Database | Supabase (PostgreSQL) |
| Realtime | Supabase Realtime (broadcast + presence) |
| Styling | Tailwind CSS |
| Excel | SheetJS (xlsx) |
| Package manager | pnpm |

---

## Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SCOREBOARD_N=5
NEXT_PUBLIC_APP_URL=
DATABASE_URL=
```

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — safe for client, used with RLS
- `SUPABASE_SERVICE_ROLE_KEY` — server only, bypasses RLS, NEVER expose to client
- `NEXT_PUBLIC_SCOREBOARD_N` — number of top players shown in live scoreboard panel
- `NEXT_PUBLIC_APP_URL` — full app URL (used for OAuth callbacks)
- `DATABASE_URL` — direct Postgres connection string (for migrations)

---

## Folder Structure

```
/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx              ← shared sidebar + topbar + right panel
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── events/
│   │   │   ├── page.tsx            ← events list
│   │   │   ├── create/
│   │   │   │   └── page.tsx        ← create event (super admin only)
│   │   │   └── [id]/
│   │   │       ├── page.tsx        ← event detail
│   │   │       ├── edit/
│   │   │       │   └── page.tsx    ← edit event (super admin only)
│   │   │       └── scores/
│   │   │           └── page.tsx    ← score entry
│   │   ├── players/
│   │   │   └── page.tsx
│   │   ├── admins/
│   │   │   └── page.tsx            ← super admin only
│   │   ├── audit-log/
│   │   │   └── page.tsx
│   │   ├── settings/
│   │   │   └── page.tsx            ← super admin only (account section visible to all)
│   │   └── profile/
│   │       └── page.tsx
│   ├── api/
│   │   ├── auth/
│   │   │   └── [...all]/
│   │   │       └── route.ts        ← Better Auth handler
│   │   └── ...                     ← other API routes as needed
│   ├── layout.tsx                  ← root layout
│   └── globals.css                 ← CSS variables including --bg-base
├── components/
│   ├── ui/                         ← reusable UI: Button, Input, Modal, Toast, Badge, Toggle, Skeleton, etc.
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── RightPanel.tsx
│   ├── events/
│   ├── players/
│   ├── scores/
│   ├── admins/
│   ├── audit/
│   └── settings/
├── lib/
│   ├── supabase/
│   │   ├── client.ts               ← browser Supabase client
│   │   ├── server.ts               ← server Supabase client (uses service role where needed)
│   │   └── middleware.ts           ← session refresh
│   ├── auth/
│   │   └── index.ts                ← Better Auth config
│   ├── audit.ts                    ← audit log helper functions
│   ├── realtime.ts                 ← realtime channel helpers
│   └── utils.ts
├── hooks/
│   ├── useRealtimeScores.ts
│   ├── usePresence.ts
│   └── ...
├── types/
│   └── index.ts                    ← all shared TypeScript types
├── middleware.ts                   ← auth session middleware
├── docs/                           ← all documentation files (this folder)
└── supabase/
    └── migrations/                 ← SQL migration files
```

---

## Naming Conventions

- Files: `kebab-case` for folders, `PascalCase` for components
- Database tables: `snake_case`
- TypeScript types: `PascalCase`
- API routes: `kebab-case`
- CSS variables: `--kebab-case`
- Environment variables: `SCREAMING_SNAKE_CASE`

---

## Auth Setup (Better Auth)

Better Auth handles:
- Email + password login
- Google OAuth login
- Session management

Better Auth config lives in `lib/auth/index.ts`.
The catch-all API route is at `app/api/auth/[...all]/route.ts`.

After login, always check the user's role from the `admins` table before rendering protected content.
Use middleware (`middleware.ts`) to protect all `/dashboard/*` routes — redirect to `/login` if no session.

---

## Supabase Client Usage

- **Client components:** use `lib/supabase/client.ts` (anon key, respects RLS)
- **Server components / API routes:** use `lib/supabase/server.ts`
- **Admin operations that bypass RLS:** use service role client in server-only code

---

## CSS Variable for Background Color

In `globals.css`:
```css
:root {
  --bg-base: #1a0a0a; /* default, overridden by value from DB */
}
```

On app load, fetch the `background_color` value from the `settings` table and apply it:
```js
document.documentElement.style.setProperty('--bg-base', color)
```

This is set in the root layout on the server and injected as an inline style on `<html>`.

---

## Pagination Convention

All list queries must be paginated. Default page size:
- Tables: 20 rows per page
- Audit log: 50 rows per page
- Events grid: 9 cards per page

Always return `{ data, count }` from list queries. Use Supabase `.range(from, to)` with `.count('exact')`.

---

## Error Handling Convention

- API routes: return `{ error: string }` with appropriate HTTP status
- Client: show toast notification on error
- Forms: show inline error below the relevant field
- Never show raw Supabase errors to the user

---

## Loading States

Every data-fetching component must have:
- A loading skeleton while fetching
- An empty state when data is empty
- An error state when fetch fails
