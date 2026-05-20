# USER_STORIES.md — User Stories & Acceptance Criteria

Format: US-[number] — [Title]
Role: who this story is for
Story: As a [role], I want to [action] so that [reason]
Acceptance Criteria: numbered list

---

## Authentication

### US-001 — Login with email and password
Role: Super Admin, Admin
Story: As a user, I want to log in with my email and password so I can access the dashboard securely.
Acceptance Criteria:
1. Email and password fields are shown on the login page
2. Invalid credentials show the message "Invalid email or password. Please try again."
3. Valid credentials redirect to /dashboard
4. Session persists across page refreshes
5. Login attempt (success or failure) is logged in audit log
6. Disabled account shows message "Your account has been disabled. Contact your Super Admin."

### US-002 — Login with Google
Role: Super Admin, Admin
Story: As a user, I want to log in with my Google account so I can access the dashboard without a separate password.
Acceptance Criteria:
1. "Continue with Google" button is shown on login page
2. Clicking it starts the Google OAuth flow
3. On success, user is redirected to /dashboard
4. The Google account email must match an existing admin account
5. Login is logged in audit log

### US-003 — Logout
Role: Super Admin, Admin
Story: As a user, I want to log out so my session is ended securely.
Acceptance Criteria:
1. Logout option is available in the sidebar
2. Clicking logout ends the session and redirects to /login
3. Logout is logged in audit log

---

## Events

### US-004 — Create event
Role: Super Admin
Story: As a Super Admin, I want to create a new event with a name, rounds, scoring criteria, and player field configuration so each event is fully customised.
Acceptance Criteria:
1. Create Event button is visible only to Super Admin
2. 4-step form: Event Details → Round Configuration → Player Fields → Review
3. Event Name is required; form cannot proceed without it
4. At least 1 round must be configured
5. At least 1 scoring criterion must be configured per round
6. Player field builder starts with Full Name, Email, IGN pre-added
7. Review step shows all configured data with edit links
8. Notice on review: event is created in DISABLED state
9. On submit: event is saved, redirect to event detail page
10. Action is logged: CREATE event

### US-005 — Enable event
Role: Super Admin
Story: As a Super Admin, I want to enable an event so admins can access and work with it.
Acceptance Criteria:
1. New events are disabled by default
2. Enable toggle is visible on event cards and event detail page (Super Admin only)
3. Enabling makes event visible and accessible to admins
4. Action is logged: ENABLE event

### US-006 — Disable event
Role: Super Admin
Story: As a Super Admin, I want to disable an event so admins cannot access it.
Acceptance Criteria:
1. Disable toggle available on event cards and event detail page (Super Admin only)
2. Disabled events are visible to admins but all actions are locked
3. Action is logged: DISABLE event

### US-007 — Edit event
Role: Super Admin
Story: As a Super Admin, I want to edit an event's details, rounds, and scoring criteria so I can correct mistakes.
Acceptance Criteria:
1. Edit Event button on event detail page (Super Admin only)
2. Form pre-filled with existing data
3. All fields from create flow are editable
4. On save: changes applied, redirect back to event detail
5. Action is logged: UPDATE event

### US-008 — View events list
Role: Super Admin, Admin
Story: As a user, I want to see all events so I know what is available.
Acceptance Criteria:
1. Events list shows all events (Super Admin) or only enabled events (Admin)
2. Each card shows: name, rounds count, players count, status
3. Search filters by event name
4. Status filter works for All, Active, Disabled
5. Results are paginated (9 per page)

---

## Rounds

### US-009 — Enable round
Role: Super Admin
Story: As a Super Admin, I want to enable a round within an event so admins can enter scores for it.
Acceptance Criteria:
1. New rounds are disabled by default
2. Enable toggle per round on event detail Overview and Rounds tabs (Super Admin only)
3. Enabling opens that round for score entry
4. Action is logged: ENABLE round

### US-010 — Disable round
Role: Super Admin
Story: As a Super Admin, I want to disable a round so score entry is locked for it.
Acceptance Criteria:
1. Disable toggle per round (Super Admin only)
2. Disabled round tab in score entry shows lock icon and message
3. Action is logged: DISABLE round

### US-011 — Edit scoring criteria
Role: Super Admin
Story: As a Super Admin, I want to add, edit, or remove scoring criteria for a round so the scoring matches the event format.
Acceptance Criteria:
1. Edit Criteria button visible on Rounds tab (Super Admin only)
2. Opens modal with same criteria builder from event creation
3. Can add new criteria, edit names/max scores, remove criteria
4. At least 1 criterion must remain
5. On save: changes applied immediately
6. Action is logged: UPDATE round

---

## Players

### US-012 — Add single player
Role: Super Admin, Admin
Story: As a user, I want to add a player using a form so I can register individual participants.
Acceptance Criteria:
1. Add Player button on event detail Players tab and global Players page
2. Slide-over form with dynamic fields matching event configuration
3. Required fields validated inline
4. On success: player appears in table, toast shown
5. Action is logged: CREATE player

### US-013 — Bulk upload players
Role: Super Admin, Admin
Story: As a user, I want to upload an Excel file to register many players at once.
Acceptance Criteria:
1. Bulk Upload button on event detail Players tab
2. Download Sample Excel generates .xlsx with column headers matching event's player fields
3. Upload accepts .xlsx and .xls only, max 10MB
4. Preview shows first 5 rows after file is selected
5. Rows with missing required fields are flagged with the reason
6. Valid row count and error row count shown before confirming
7. On confirm: valid players inserted, errors skipped
8. Toast shows how many players were uploaded
9. Action is logged: UPLOAD player (with count)

### US-014 — Edit player
Role: Super Admin, Admin
Story: As a user, I want to edit a player's information so I can correct mistakes.
Acceptance Criteria:
1. Edit icon on player table rows (all roles)
2. Same slide-over form as add player, pre-filled with current values
3. On save: changes applied
4. Action is logged: UPDATE player

### US-015 — Delete player
Role: Super Admin
Story: As a Super Admin, I want to delete a player so I can remove incorrect entries.
Acceptance Criteria:
1. Delete icon on player table rows (Super Admin only)
2. Confirmation dialog before deleting
3. On confirm: player and all their scores are deleted
4. Action is logged: DELETE player

---

## Scores

### US-016 — Enter scores
Role: Super Admin, Admin
Story: As a user, I want to enter scores for each player per criterion per round so results are recorded.
Acceptance Criteria:
1. Score entry only available when round is enabled
2. Score table shows one column per criterion for the selected round
3. Clicking a cell opens a number input (min 0, max criterion's max_score)
4. Saving on blur or Enter persists to database
5. Total column auto-calculates sum instantly
6. Action is logged: UPDATE score

### US-017 — Real-time score updates
Role: Super Admin, Admin
Story: As a user, I want to see other admins' score entries in real time so I have the latest data without refreshing.
Acceptance Criteria:
1. When another admin saves a score, it updates on my screen immediately
2. No page refresh required
3. Updated cell shows a brief flash animation
4. Total column updates instantly after each remote change

### US-018 — Field-level locking
Role: Super Admin, Admin
Story: As a user, I want to be prevented from editing a cell another admin is currently editing so scores are not overwritten.
Acceptance Criteria:
1. When an admin focuses a cell, it becomes locked for all other admins
2. Locked cell shows a lock icon and "[Admin Name] is editing..." label
3. Locked cell cannot be clicked or edited by others
4. When admin saves or blurs, the cell is unlocked immediately for others
5. If admin disconnects unexpectedly, lock is released within 60 seconds

### US-019 — Live scoreboard panel
Role: Super Admin, Admin
Story: As a user, I want to see the top N players by total score so I can see the leaderboard at a glance.
Acceptance Criteria:
1. Right panel shows top N players (N from settings)
2. Leaderboard updates in real time as scores change
3. Event and round can be selected from dropdowns in the panel
4. Rank, player IGN, and total score shown per row

---

## Admins

### US-020 — Create admin
Role: Super Admin
Story: As a Super Admin, I want to create admin accounts so team members can access the dashboard.
Acceptance Criteria:
1. Add Admin button on Admin Management page (Super Admin only)
2. Modal with: Full Name, Email, Password, Confirm Password
3. Validation: all required, valid email, passwords match, min 8 characters
4. On success: admin created as active, toast shown
5. Action is logged: CREATE admin

### US-021 — Disable admin
Role: Super Admin
Story: As a Super Admin, I want to disable an admin account so I can revoke access without deleting.
Acceptance Criteria:
1. Enable/Disable toggle on each admin row
2. Confirmation dialog before disabling
3. Disabled admin cannot log in
4. If admin is currently logged in, their session is revoked on next request
5. Action is logged: DISABLE admin

### US-022 — Enable admin
Role: Super Admin
Story: As a Super Admin, I want to re-enable a disabled admin account to restore their access.
Acceptance Criteria:
1. Enable toggle on disabled admin rows
2. No confirmation needed (enabling is not destructive)
3. On enable: admin can log in again
4. Action is logged: ENABLE admin

### US-023 — Edit admin
Role: Super Admin
Story: As a Super Admin, I want to edit an admin's name and reset their password.
Acceptance Criteria:
1. Edit icon on admin row opens Edit Admin modal
2. Full Name is editable
3. Email is read-only
4. Reset Password toggle reveals new password fields
5. On save: changes applied
6. Action is logged: UPDATE admin or UPDATE admin (password reset)

---

## Audit Log

### US-024 — View audit log
Role: Super Admin, Admin
Story: As a user, I want to see a log of all actions so I can track what happened and who did it.
Acceptance Criteria:
1. Audit Log page shows all logged entries (Super Admin sees all, Admin sees event-level activity)
2. Columns: Timestamp, User, Role, Action, Details, IP Address
3. Entries ordered by newest first
4. Paginated: 50 per page

### US-025 — Filter audit log
Role: Super Admin, Admin
Story: As a user, I want to filter the audit log so I can find specific entries quickly.
Acceptance Criteria:
1. Search by user name or details text
2. Filter by action type (Login, Create, Update, Delete, Enable, Disable, Upload, Export)
3. Filter by role (Super Admin, Admin)
4. Filter by date range (start and end date)
5. Multiple filters can be active at once
6. "Clear Filters" link resets all filters

### US-026 — Export audit log
Role: Super Admin
Story: As a Super Admin, I want to export the audit log so I can keep records offline.
Acceptance Criteria:
1. Export Log button on Audit Log page (Super Admin only)
2. Exports current filtered view as CSV or Excel
3. Action is logged: EXPORT audit_log

---

## Settings

### US-027 — Configure background color
Role: Super Admin
Story: As a Super Admin, I want to set the dashboard background color so I can customise it for our team.
Acceptance Criteria:
1. Background Color picker in Settings > Appearance (Super Admin only)
2. Color picker with hex input and 8 preset swatches
3. Live preview updates as color changes
4. On save: --bg-base CSS variable updated for all users sitewide
5. Color persisted in settings table
6. Action is logged: UPDATE settings

### US-028 — Configure scoreboard
Role: Super Admin
Story: As a Super Admin, I want to set the top N count and title for the live scoreboard panel.
Acceptance Criteria:
1. Top Players Count input (min 1, max 20) in Settings > Scoreboard
2. Scoreboard Title input in Settings > Scoreboard
3. On save: live scoreboard panel reflects new values
4. Action is logged: UPDATE settings

### US-029 — Update own account
Role: Super Admin, Admin
Story: As a user, I want to update my name, email, and profile picture.
Acceptance Criteria:
1. Account section in Settings accessible to all roles
2. Full Name and Email are editable
3. Profile picture upload accepts JPG/PNG, max 2MB
4. On save: changes reflected in top bar and profile page
5. Action is logged: UPDATE admin

### US-030 — Change own password
Role: Super Admin, Admin
Story: As a user, I want to change my password securely.
Acceptance Criteria:
1. Security section in Settings accessible to all roles
2. Current Password required before setting new password
3. Password strength indicator shown on New Password field
4. Passwords must match
5. Min 8 characters required
6. Action is logged: UPDATE admin (password reset)

### US-031 — Manage active sessions
Role: Super Admin, Admin
Story: As a user, I want to see and revoke my active sessions so I can secure my account.
Acceptance Criteria:
1. Active Sessions table shows device, location, last active, and revoke option
2. Current session labeled "This device" (no revoke option for current)
3. Revoking a session ends it immediately
4. "Revoke All Other Sessions" ends all sessions except current
