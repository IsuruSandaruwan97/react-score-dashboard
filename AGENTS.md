# BLOCKBOARD — Codex Instructions

## MANDATORY FIRST STEPS
Before writing any code, read ALL of these files in order
1. `docsSETUP.md` — project structure, stack, env vars, conventions
2. `docsSCHEMA.md` — full database schema and relationships
3. `docsREALTIME.md` — Supabase Realtime and presence implementation
4. `docsROLES.md` — role logic, access control, what each role can do
5. `docsSCREENS.md` — all 11 screens, fields, forms, behaviors
6. `docsUSER_STORIES.md` — full user stories with acceptance criteria
7. `docsAUDIT.md` — how audit logging works, what gets logged
8. `designs` — UI design reference images for all screens. Match the implementation as closely as possible to these designs.

Do not skip any file. Do not assume anything not written in these docs.

---

## PROJECT OVERVIEW

Name BLOCKBOARD
Purpose Minecraft team event scoreboard admin dashboard
Roles Super Admin, Admin
Stack Next.js (App Router), Supabase, Better Auth, TypeScript

---

## CORE RULES

- Never hardcode event names, player fields, or scoring criteria — everything is dynamic
- Events and rounds are DISABLED by default — Super Admin must explicitly enable them
- Every user action must be recorded in the audit log (see `docsAUDIT.md`)
- All list pages must be paginated — never load all records at once
- All Supabase queries must use RLS-safe patterns (see `docsSCHEMA.md`)
- Real-time score updates and admin presence use Supabase Realtime (see `docsREALTIME.md`)
- Background color is stored in DB and applied via CSS variable `--bg-base` globally
- Use TypeScript strictly — no `any` types
- Use server components where possible, client components only when needed (interactivity, realtime)
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client

---

## FOLDER STRUCTURE

Follow the structure defined in `docsSETUP.md` exactly.

---

## WHEN ADDING A NEW FEATURE

1. Check `docsUSER_STORIES.md` for the relevant story
2. Check `docsSCHEMA.md` for the tables involved
3. Check `docsROLES.md` for who can access it
4. Add audit log entry (see `docsAUDIT.md`)
5. Add pagination if listing data
6. Add loading skeleton and empty state

---

## WHEN IN DOUBT

Read the relevant doc file. Do not guess. Do not use placeholder data in production code.
