# BLOCKBOARD — Claude Code Instructions

## MANDATORY FIRST STEPS
Before writing any code, read ALL of these files in order:
1. `designs/styles.css` — all CSS variables, color tokens, and style patterns
2. `designs/shell.jsx` — global layout: sidebar, topbar, right panel
3. `designs/controls.jsx` — all reusable UI components
4. `designs/icons.jsx` — available icon set
5. `docs/SETUP.md` — project structure, stack, env vars, conventions
6. `docs/SCHEMA.md` — full database schema and relationships
7. `docs/REALTIME.md` — Supabase Realtime and presence implementation
8. `docs/ROLES.md` — role logic, access control, what each role can do
9. `docs/SCREENS.md` — all 11 screens, fields, forms, behaviors
10. `docs/USER_STORIES.md` — full user stories with acceptance criteria
11. `docs/AUDIT.md` — how audit logging works, what gets logged

Do not skip any file. Do not assume anything not written in these docs.

---

## DESIGN REFERENCES

All UI design files are in the `designs/` folder. These are React JSX components
exported from Claude Design. When building any screen, read the corresponding
design file first and match it as closely as possible.

| File | Screen |
|---|---|
| `designs/login.jsx` | Login page |
| `designs/dashboard.jsx` | Dashboard home |
| `designs/events.jsx` | Events list |
| `designs/event-create.jsx` | Create / Edit event |
| `designs/event-detail.jsx` | Event detail |
| `designs/score-entry.jsx` | Score entry |
| `designs/players.jsx` | Players global page |
| `designs/admins.jsx` | Admin management |
| `designs/audit.jsx` | Audit log |
| `designs/settings.jsx` | Settings |
| `designs/profile.jsx` | Profile |
| `designs/shell.jsx` | Global layout (sidebar, topbar, right panel) |
| `designs/controls.jsx` | Reusable UI controls and components |
| `designs/icons.jsx` | Icon set used across the app |
| `designs/styles.css` | All styles, CSS variables, color tokens |
| `designs/data.jsx` | Mock data structures (use as type reference) |
| `designs/app.jsx` | App entry and routing reference |
| `designs/BLOCKBOARD.html` | Full HTML preview of the design |

IMPORTANT RULES FOR USING DESIGN FILES:
- Read `designs/styles.css` first — it contains all CSS variables and tokens to use
- Read `designs/shell.jsx` before building any authenticated screen — it defines the layout
- Read `designs/controls.jsx` before creating any UI component — reuse what already exists
- Read `designs/icons.jsx` to know which icons are available
- Extract components, styles, and patterns from these files into the real implementation
- Do not copy design files directly into the app — they are reference only
- The design files use mock data — replace with real Supabase data in implementation

---

## PROJECT OVERVIEW

**Name:** BLOCKBOARD
**Purpose:** Minecraft team event scoreboard admin dashboard
**Roles:** Super Admin, Admin
**Stack:** Next.js (App Router), Supabase, Better Auth, TypeScript

---

## CORE RULES

- Never hardcode event names, player fields, or scoring criteria — everything is dynamic
- Events and rounds are DISABLED by default — Super Admin must explicitly enable them
- Every user action must be recorded in the audit log (see `docs/AUDIT.md`)
- All list pages must be paginated — never load all records at once
- All Supabase queries must use RLS-safe patterns (see `docs/SCHEMA.md`)
- Real-time score updates and admin presence use Supabase Realtime (see `docs/REALTIME.md`)
- Background color is stored in DB and applied via CSS variable `--bg-base` globally
- Use TypeScript strictly — no `any` types
- Use server components where possible, client components only when needed (interactivity, realtime)
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client

---

## FOLDER STRUCTURE

Follow the structure defined in `docs/SETUP.md` exactly.

---

## WHEN ADDING A NEW FEATURE

1. Check `docs/USER_STORIES.md` for the relevant story
2. Check `docs/SCHEMA.md` for the tables involved
3. Check `docs/ROLES.md` for who can access it
4. Read the corresponding `designs/*.jsx` file for UI reference
5. Add audit log entry (see `docs/AUDIT.md`)
6. Add pagination if listing data
7. Add loading skeleton and empty state

---

## WHEN IN DOUBT

Read the relevant doc file. Do not guess. Do not use placeholder data in production code.
