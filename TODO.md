# BLOCKBOARD — Build TODO

Track all implementation tasks. Mark `[x]` when complete.

---

## STEP 1 — PROJECT FOUNDATION
- [x] Initialize Next.js 14 with App Router, TypeScript strict, Tailwind CSS using pnpm
- [x] Install dependencies: @supabase/supabase-js @supabase/ssr better-auth xlsx date-fns
- [x] Create exact folder structure from docs/SETUP.md
- [x] Create .env.local.example with all variables from docs/SETUP.md
- [x] Extract all CSS variables, classes, and tokens from designs/styles.css into globals.css exactly
- [x] Set up Supabase browser client in lib/supabase/client.ts
- [x] Set up Supabase server client in lib/supabase/server.ts
- [x] Set up Better Auth in lib/auth/index.ts with email/password and Google OAuth
- [x] Set up Better Auth API route at app/api/auth/[...all]/route.ts
- [x] Set up middleware.ts to protect /dashboard/* routes
- [x] Create lib/audit.ts helper as defined in docs/AUDIT.md
- [x] Create lib/realtime.ts with channel helper functions
- [x] Create all TypeScript types in types/index.ts based on docs/SCHEMA.md

---

## STEP 2 — DATABASE MIGRATIONS
- [x] Create supabase/migrations/ folder with numbered SQL migration files
- [x] All tables: admins, events, rounds, scoring_criteria, player_field_definitions, players, scores, score_locks, settings, audit_logs
- [x] All RLS policies for every table
- [x] Enable Realtime on scores, score_locks, and settings tables
- [x] Function: get_player_round_total(player_id, round_id)
- [x] Function: get_player_event_total(player_id, event_id)
- [x] Function: get_round_leaderboard(round_id, limit_count)
- [x] Function: clean_stale_locks()
- [x] Trigger: auto-update updated_at on events and players tables
- [x] Seed: settings table default row

---

## STEP 3 — SHARED LAYOUT AND COMPONENTS
- [x] Build every component from designs/controls.jsx into components/ui/ as TypeScript React components
- [x] Create components/ui/icons.tsx replicating all icons from designs/icons.jsx
- [x] Build components/layout/Sidebar.tsx — exact replica, hide Admins nav for admin role
- [x] Build components/layout/TopBar.tsx — exact replica, greeting, role badge
- [x] Build components/layout/RightPanel.tsx — exact replica, accepts children
- [x] Build app/(dashboard)/layout.tsx combining Sidebar, TopBar, RightPanel
- [x] Fetch background_color from settings in root layout, apply to --bg-base CSS variable
- [x] Create AdminContext with current admin and role
- [x] Build hooks/useGlobalPresence.ts
- [x] Build hooks/useRealtimeScores.ts
- [x] Build hooks/usePresence.ts

---

## STEP 4 — LOGIN PAGE
- [x] Build /login page matching designs/login.jsx exactly
- [x] Wire up email/password sign in with Better Auth
- [x] Wire up Google OAuth button
- [x] On success: redirect to /dashboard
- [x] On failure: show error message
- [x] On disabled account: show disabled message
- [x] Log LOGIN to audit_log on every attempt

---

## STEP 5 — DASHBOARD HOME
- [x] Build /dashboard page matching designs/dashboard.jsx exactly
- [x] Fetch in parallel: event counts, player count, admin count
- [x] 4 stat cards with real DB data
- [x] Recent Events table (latest 5)
- [x] Recent Activity (latest 6 audit logs) with date-fns relative time
- [x] Top Players section with event selector and get_round_leaderboard()
- [x] Right panel: online admins from useGlobalPresence
- [x] Loading skeletons and empty states

---

## STEP 6 — EVENTS LIST
- [x] Build /events page matching designs/events.jsx exactly
- [x] Fetch events with rounds count and players count
- [x] Admin role sees only enabled events
- [x] Search filter (ilike on event name)
- [x] Status filter on is_enabled column
- [x] Pagination: 9 per page with Supabase .range() and .count('exact')
- [x] Enable/Disable toggle (super_admin only), logs ENABLE/DISABLE
- [x] Create Event button (super_admin only) → /events/create
- [x] Empty state
- [x] Right panel with aggregate stats

---

## STEP 7 — CREATE AND EDIT EVENT
- [x] Build /events/create and /events/[id]/edit matching designs/event-create.jsx
- [x] Super Admin only (middleware redirect)
- [x] Step 1: Event details form with validation
- [x] Step 2: Dynamic round sections with criteria builder
- [x] Step 3: Player field builder with sample Excel preview (SheetJS)
- [x] Step 4: Review with edit links and disabled state notice
- [x] On create: insert event, rounds, criteria, field_definitions, log CREATE event
- [x] On edit: update/upsert all records, log UPDATE event
- [x] Redirect to /events/[id] on success

---

## STEP 8 — EVENT DETAIL
- [x] Build /events/[id] page matching designs/event-detail.jsx
- [x] Fetch event with rounds, criteria, player count
- [x] Enable/Disable toggle on event header
- [x] Edit Event button (super_admin only)
- [x] Tab: Overview — round list with enable/disable, player summary, event stats
- [x] Tab: Rounds — expandable cards, Edit Criteria modal (super_admin only)
- [x] Tab: Players — paginated table, Add Player slide-over, Bulk Upload modal
- [x] Tab: Scores — score entry component
- [x] Right panel: active admins, export scores button

---

## STEP 9 — SCORE ENTRY
- [x] Build /events/[id]/scores matching designs/score-entry.jsx
- [x] 9a: Static grid — rounds, criteria, players paginated, existing scores, totals, rank
- [x] 9b: Editable cells — click to edit, blur/Enter saves, optimistic update, log UPDATE score
- [x] 9c: Realtime broadcast — subscribe channel, broadcast SCORE_UPDATE, receive + flash + recalculate
- [x] 9d: Admin presence — subscribe presence channel, track on mount, update on focus/blur
- [x] 9e: Field-level locking — locked cells show lock icon + admin name, cannot be clicked
- [x] 9f: score_locks DB fallback — upsert on focus, delete on blur, fetch on load, Realtime sync
- [x] 9g: Live scoreboard right panel — event/round dropdowns, get_round_leaderboard, Realtime updates
- [x] 9h: Final details — auto-save indicator, reconnect banner, round tabs, pagination, setInterval cleanup

---

## STEP 10 — PLAYERS GLOBAL
- [x] Build /players page matching designs/players.jsx
- [x] Fetch all players across all events with event name and added_by name
- [x] Extract Full Name, Email, IGN from field_values for table columns
- [x] Search (ilike on jsonb field_values)
- [x] Event filter dropdown
- [x] Sortable columns
- [x] Pagination: 20 per page
- [x] Edit slide-over, delete with confirm (super_admin only)
- [x] Add Player: event selector, then dynamic slide-over
- [x] Export CSV (super_admin only) with SheetJS, log EXPORT
- [x] Right panel: total count and per-event breakdown

---

## STEP 11 — ADMIN MANAGEMENT
- [x] Build /admins page matching designs/admins.jsx
- [x] Super Admin only (middleware redirect)
- [x] Fetch admins paginated 20 per page
- [x] Search by full_name or email
- [x] Avatar initials with consistent color from name hash
- [x] Last Active with date-fns relative time
- [x] Enable/Disable toggle with confirm dialog, log ENABLE/DISABLE admin
- [x] Add Admin modal — create Better Auth user + insert admins row, log CREATE admin
- [x] Edit Admin modal — update name + optional password reset, log UPDATE admin
- [x] Right panel: active count, disabled count, recently active list

---

## STEP 12 — AUDIT LOG
- [x] Build /audit-log page matching designs/audit.jsx
- [x] Fetch audit_logs paginated 50 per page ordered by created_at desc
- [x] Search: ilike on details or admin_name
- [x] Action type filter
- [x] Role filter
- [x] Date range filter (gte/lte on created_at)
- [x] Clear Filters resets all filter state
- [x] Row click expands full details
- [x] Export (super_admin only) with SheetJS, log EXPORT audit_log
- [x] Right panel: today count, week count, count per action type

---

## STEP 13 — SETTINGS
- [x] Build /settings page matching designs/settings.jsx
- [x] Appearance section (super_admin only): color picker, presets, live preview, save → update settings + --bg-base, log UPDATE settings
- [x] Scoreboard section: Top Players Count, Scoreboard Title, save, log UPDATE settings
- [x] Account section (all roles): Full Name, Email, profile picture upload to Supabase Storage, save, log UPDATE admin
- [x] Security section (all roles): Change password with strength indicator, Active Sessions with revoke, log UPDATE admin

---

## STEP 14 — PROFILE
- [x] Build /profile page matching designs/profile.jsx
- [x] Fetch current admin + login history from audit_logs (latest 10 LOGIN entries)
- [x] Change Photo: upload to Supabase Storage avatars bucket, update admins.avatar_url
- [x] Edit Information toggle: update full_name and email, log UPDATE admin
- [x] Login History table with success/failed status from audit_log details

---

## STEP 15 — FINAL INTEGRATION AND VERIFICATION
- [x] Update admins.last_active_at on every authenticated request in middleware
- [x] Verify --bg-base is fetched from settings in root layout and applied on every page load
- [x] Verify Supabase Realtime enabled on scores, score_locks, settings tables
- [x] Verify all RLS policies work correctly for both roles
- [x] Verify all forms have inline validation with exact error messages from docs/SCREENS.md
- [x] Verify all lists have loading skeletons and empty states
- [x] Verify every mutation calls logAction from lib/audit.ts
- [x] Verify super_admin only routes redirect admin role
- [x] Verify disabled admin is signed out on next request
- [x] Verify bulk Excel upload and sample Excel generation work correctly
- [x] Verify score totals recalculate on every local and remote change
- [x] Verify all presence channels clean up on unmount
- [x] Fix all TypeScript errors — no any types
- [x] Verify all 31 user stories in docs/USER_STORIES.md meet acceptance criteria
