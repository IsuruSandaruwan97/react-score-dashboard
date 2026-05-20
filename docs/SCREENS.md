# SCREENS.md — All Screens Reference

11 screens total. Every field, form, table, modal, and behavior is listed here.
For role-based visibility, see ROLES.md. For audit logging, see AUDIT.md.

---

## Global Layout (all authenticated screens)

Sidebar nav icons (icon only, tooltip on hover):
- Home → /dashboard
- Events → /events
- Players → /players
- Scores → /events (navigates to events list, then selects event)
- Admins → /admins (Super Admin only, hidden for Admin)
- Audit Log → /audit-log
- Settings → /settings
- User avatar and Logout at bottom

Top bar (every screen):
- Current page title
- Greeting: "Good [morning/afternoon/evening], [Username]" with role badge
- Role badge text: "SUPER ADMIN" or "ADMIN"
- Search icon (expands to input on click)
- Notification bell with unread count badge
- User avatar (opens profile on click)

---

## SCREEN 1 — LOGIN (/login)

No sidebar. No top bar. No right panel.

Fields:
- App name: "BLOCKBOARD"
- App tagline: "Minecraft Event Scoreboard"
- Email input (type: email, required)
- Password input (type: password, required) with show/hide toggle
- Error message: "Invalid email or password. Please try again." — shown on failed auth
- Sign In button (submits form)
- Divider text: "or continue with"
- Continue with Google button (triggers Google OAuth)
- Footer text: "Having trouble signing in? Contact your Super Admin."

Rules:
- No sign up link or register option
- On success: redirect to /dashboard
- On Google OAuth success: redirect to /dashboard
- Disabled admin message: "Your account has been disabled. Contact your Super Admin."

---

## SCREEN 2 — DASHBOARD HOME (/dashboard)

Right panel: Online Admins list

Stat cards (4 total):
- "Total Events" — count of all events
- "Active Events" — count of events where is_enabled = true
- "Total Players" — count of all players across all events
- "Total Admins" (Super Admin view) or "Active Sessions" (Admin view)

Recent Events section:
- Section label: "Recent Events"
- Link: "View All →" → /events
- Table columns: Event Name, Rounds, Players, Status, Action
- Status values: "Active" (is_enabled=true), "Disabled" (is_enabled=false)
- Action: "View →" button per row → /events/[id]
- Shows latest 5 events ordered by created_at desc

Recent Activity section:
- Section label: "Recent Activity"
- Link: "View Full Audit Log →" → /audit-log
- List of latest 6 audit log entries
- Each entry: admin name + action details + relative time (e.g. "2 min ago")

Top Players section:
- Section label: "Top Players"
- Event selector dropdown (lists all events)
- Ranked list: rank number, player IGN (from field_values.IGN), total score across all rounds
- Shows top 5 players for selected event

Right panel — Online Admins:
- Panel label: "Online Now"
- Lists all admins from global presence channel
- Per admin: name, role label, online/offline dot, event name if currently scoring
- Shows total online count: "X admins online"

---

## SCREEN 3 — EVENTS LIST (/events)

Right panel: Event summary stats

Filter bar:
- Search input (placeholder: "Search events...")
- Status filter dropdown: "All Status", "Active", "Disabled"
- "＋ Create Event" button → /events/create (Super Admin only)

Event cards (9 per page):
- Event Name
- Rounds count
- Players count
- Status badge: "Active" or "Disabled"
- Enable/Disable toggle (Super Admin only) — calls enable/disable API, logs action
- "View Details →" button → /events/[id]

Empty state:
- Message: "No events yet"
- Sub: "Create your first event to get started"
- "＋ Create Event" button (Super Admin only)

Pagination: 9 cards per page, show total count

Right panel:
- "Event Summary" label
- Total Events: [count]
- Active: [count]
- Disabled: [count]
- Total Rounds: [count]
- Total Players: [count]

---

## SCREEN 4 — CREATE EVENT (/events/create) | EDIT EVENT (/events/[id]/edit)

Super Admin only. 4-step form with step progress indicator.

Step 1 — Event Details:
- "Event Name" input (required, placeholder: "e.g. Vesak Minecraft Event 2025")
- "Description" textarea (optional, 4 rows, placeholder: "Describe this event...")
- "Banner Color" color picker
- "Number of Rounds" number input (required, min: 1)
- Button: "Next: Round Configuration →"

Step 2 — Round Configuration:
- Section label: "Configure Rounds"
- Section sub: "Set up each round and its scoring criteria. Round total = sum of all criteria scores."
- For each round (count from Step 1):
  - "Round Name" input (required, placeholder: "e.g. Building Challenge")
  - Scoring Criteria sub-label: "Scoring Criteria"
  - Criteria rows: "Criterion Name" input (placeholder: "e.g. Creativity") + "Max Score" number input (placeholder: "100") + Remove (✕) button
  - "＋ Add Criterion" button (adds a new empty row)
- Buttons: "← Back", "Next: Player Fields →"

Step 3 — Player Fields:
- Section label: "Configure Player Fields"
- Section sub: "Define what information will be collected for each player in this event."
- Notice: "Player ID and Created At are always included automatically"
- Field rows (dynamic):
  - "Field Name" input (required, placeholder: "e.g. IGN")
  - "Field Type" dropdown: Text, Email, Number, URL
  - "Required" toggle
  - Remove (✕) button
- Default pre-added rows:
  - Full Name | Text | Required ON
  - Email | Email | Required ON
  - IGN (In-Game Name) | Text | Required ON
- "＋ Add Field" button
- Sample Excel Preview: table showing column headers matching configured fields
  - Label: "This is what the bulk upload Excel template will look like"
- Buttons: "← Back", "Next: Review →"

Step 4 — Review & Create:
- Section label: "Review Your Event"
- Section sub: "Double-check everything before creating the event."
- Event Details summary card: shows name, description, banner color, number of rounds. "Edit →" link back to Step 1.
- Rounds & Criteria summary card: each round with its criteria and max scores. "Edit →" link back to Step 2.
- Player Fields summary card: table of field name, type, required. "Edit →" link back to Step 3.
- Notice: "This event will be created in DISABLED state. Enable it from the Events page when ready."
- Buttons: "← Back", "✓ Create Event"
- On success: redirect to /events/[id], show toast "Event created successfully!"
- Log: CREATE event

Edit flow: same form pre-filled with existing data. Button text: "Save Changes".
Log: UPDATE event on save.

---

## SCREEN 5 — EVENT DETAIL (/events/[id])

Right panel: Active admins in event + actions

Event header:
- Event Name (large)
- Description (if any)
- Meta: created date, created by, rounds count, players count
- Status badge: "ACTIVE" or "DISABLED"
- Enable/Disable toggle (Super Admin only) — logs ENABLE or DISABLE action
- "Edit Event" button → /events/[id]/edit (Super Admin only)

Tabs: Overview | Rounds | Players | Scores

--- TAB: Overview ---

Round list:
- Each round row: Round Name, Status badge, criteria count, Enable/Disable toggle (Super Admin only), "View Scores →" link
- Enable/Disable toggle logs ENABLE or DISABLE action

Players summary:
- Total players count
- Top 3 players: rank, IGN, total score

Event stats card:
- Total Players
- Total Rounds
- Active Rounds
- Highest Score: [score] by [IGN]
- Average Score

--- TAB: Rounds ---

Each round as expandable card:
Collapsed state: Round Name, Status badge, criteria count, max score total, Enable/Disable toggle (Super Admin only)
Expanded state:
- Table columns: Criterion Name, Max Score
- "Edit Criteria" button (Super Admin only) → opens Edit Criteria modal

Edit Criteria modal (Super Admin only):
- Title: "Edit Scoring Criteria — [Round Name]"
- Same criteria builder as Step 2
- Buttons: "Cancel", "Save Changes"
- On save: log UPDATE round action

--- TAB: Players ---

Filter bar:
- Search input (placeholder: "Search players...")
- "＋ Add Player" button → opens Add Player slide-over
- "⬆ Bulk Upload" button → opens Bulk Upload modal

Table:
- Columns: # + dynamic columns matching event's player_field_definitions + Actions
- Actions: Edit icon (all roles), Delete icon (Super Admin only)
- Delete: show confirmation dialog before deleting. Log DELETE player action.
- Pagination: 20 per page

Add Player slide-over:
- Title: "Add New Player"
- Dynamic form fields matching event's player_field_definitions (field_name as label, field_type as input type, is_required for validation)
- Required field validation inline
- Buttons: "Cancel", "Add Player"
- On success: toast "Player added!", log CREATE player action

Bulk Upload modal:
- Step 1: "First, download the sample Excel file with the correct column headers."
  - "⬇ Download Sample Excel" button — generates .xlsx with column headers matching player_field_definitions
- Step 2: File upload area
  - Accepts: .xlsx, .xls only
  - Max size: 10MB
  - Label: "Drag your Excel file here or click to browse"
- Step 3 (after file selected):
  - "Preview — [N] rows found" label
  - Preview table showing first 5 rows
  - Error rows highlighted with reason (e.g. "Missing required field: Email")
  - Summary: "[X] rows valid, [Y] rows with errors"
- Buttons: "Cancel", "Back", "Upload [X] Players"
- On success: toast "[N] players uploaded successfully!", log UPLOAD player action

--- TAB: Scores ---

Renders Screen 6 (Score Entry) scoped to this event.

Right panel:
- "Active in this Event" label
- List of admins currently on this event (from presence)
- "Enable Event" / "Disable Event" button (Super Admin only)
- "Export Scores (Excel)" button (Super Admin only) — log EXPORT action

---

## SCREEN 6 — SCORE ENTRY (/events/[id]/scores)

Right panel: Live Top N Scoreboard

Heading: "Score Entry — [Event Name]"

Round selector tabs:
- One tab per round ordered by order_index
- Disabled round tab: grayed, lock icon, tooltip "This round is not enabled yet"
- Active tab: selected round

Disabled round selected state:
- Lock icon
- Message: "This round is not enabled. Contact your Super Admin to enable it."

Enabled round:
- Auto-save indicator: "✓ All changes saved" or "Saving..." with spinner

Score table:
- Sticky column headers
- Columns: Rank | Player IGN | [Criterion 1 Name] | [Criterion 2 Name] | ... | Total
- Columns are dynamic based on the round's scoring_criteria ordered by order_index
- "Total" column: auto-sum of all criteria scores for that player, updates instantly
- Top 3 ranked rows: rank 1, rank 2, rank 3 visually distinguished
- Pagination: 20 players per page

Score cell behavior:
- Default: shows score value (integer) or "—" if no score entered
- Hover: cursor pointer, slight highlight
- On click (this admin, cell not locked):
  - Becomes a number input
  - Pre-filled with current value
  - Min: 0, Max: criterion's max_score (if set)
  - Saves on blur or Enter key press
  - On save: upsert to scores table, broadcast SCORE_UPDATE, log UPDATE score action
  - On save: call clearEditing() in presence hook
- Locked (another admin editing):
  - Shows lock icon
  - Shows "[Admin Name] is editing..." label below cell
  - Cannot be clicked
  - Tooltip: "Locked by [Admin Name]"
- Flash animation: when a SCORE_UPDATE broadcast is received from another admin, the cell flashes briefly

Right panel — Live Scoreboard:
- Title: "Top [N] Players" — N from NEXT_PUBLIC_SCOREBOARD_N env var
- Event dropdown (to switch event)
- Round dropdown (to switch round)
- Ranked list: rank number, player IGN, total score
- "Updates live" label with animated dot
- "Updated just now" label (updates on each score change)

---

## SCREEN 7 — PLAYERS GLOBAL (/players)

Right panel: Player stats

Filter bar:
- Search input (placeholder: "Search by name, email, or IGN...")
- Event filter dropdown: "All Events" + each event name
- "＋ Add Player" button
- "⬇ Export CSV" button (Super Admin only) — log EXPORT action

Table:
- Columns: # | Full Name | Email | IGN | Event | Added By | Added On | Actions
- Full Name, Email, IGN pulled from player's field_values JSONB
- Actions: Edit icon, Delete icon with confirmation (Super Admin only)
- Sortable column headers (click to sort asc/desc)
- Pagination: 20 per page

Add Player flow:
- First: event selector dialog — "Which event is this player for?" dropdown + "Continue" button
- Then: same slide-over form as in Event Detail > Players tab

Right panel:
- "Player Stats" label
- Total players: [count]
- Per event breakdown: each event name → player count

---

## SCREEN 8 — ADMIN MANAGEMENT (/admins)

Super Admin only. Right panel: Admin activity.

Filter bar:
- Search input (placeholder: "Search admins...")
- "＋ Add Admin" button → opens Add Admin modal

Table:
- Columns: Avatar (initials circle) | Name | Email | Status | Last Active | Created On | Actions
- Status: "Active" or "Disabled"
- Last Active: relative time (e.g. "2 hours ago", "Never")
- Actions: Enable/Disable toggle, Edit icon
- Pagination: 20 per page

Add Admin modal:
- Title: "Add New Admin"
- "Full Name" input (required, placeholder: "e.g. John Perera")
- "Email Address" input (required, type: email, placeholder: "john@example.com")
- "Password" input (required, type: password, show/hide toggle, helper: "The admin will be able to change this after logging in")
- "Confirm Password" input (required, type: password, show/hide toggle)
- Validation: all required, valid email, passwords match, min 8 characters
- Buttons: "Cancel", "Create Admin"
- On success: toast "Admin account created for [Name]!", log CREATE admin action

Edit Admin modal:
- Title: "Edit Admin — [Full Name]"
- "Full Name" input (editable, pre-filled)
- "Email Address" input (read-only)
- "Reset Password" toggle — if enabled:
  - "New Password" input (show/hide)
  - "Confirm Password" input (show/hide)
- Buttons: "Cancel", "Save Changes"
- On save: log UPDATE admin action (or UPDATE admin — password reset)

Enable/Disable toggle:
- If disabling: show confirmation dialog
  - Message: "Are you sure you want to disable [Name]? They will not be able to log in."
  - Buttons: "Cancel", "Disable Admin"
  - On confirm: log DISABLE admin action
- If enabling: log ENABLE admin action

Right panel:
- "Admin Activity" label
- Active: [count]
- Disabled: [count]
- "Recently Active" list: admin name, last action description, relative time (5 most recent)

---

## SCREEN 9 — AUDIT LOG (/audit-log)

Right panel: Action breakdown counts

Filter bar:
- Search input (placeholder: "Search by user or details...")
- Action Type dropdown: All Actions | Login | Logout | Create | Update | Delete | Enable | Disable | Upload | Export
- Role filter dropdown: All Roles | Super Admin | Admin
- Start date picker
- End date picker
- "Clear Filters" link (visible only when any filter is active)
- "⬇ Export Log" button (Super Admin only) — logs EXPORT audit_log action

Table:
- Columns: Timestamp | User | Role | Action | Details | IP Address
- Timestamp: full datetime format "Jan 15, 2025 14:32:05"
- User: avatar initials circle + admin display name
- Role: badge "Super Admin" or "Admin"
- Action: badge with value (LOGIN, LOGOUT, CREATE, UPDATE, DELETE, ENABLE, DISABLE, UPLOAD, EXPORT)
- Details: descriptive text (see AUDIT.md for formats)
- IP Address: formatted, muted style
- Row click: expands to show full raw detail
- Alternating row backgrounds
- Pagination: 50 per page, total count shown ("Showing 1–50 of 1,234 entries")

Right panel:
- "Action Breakdown" label
- Today's entries: [count]
- This week's entries: [count]
- Count per action type (list all action types with count)

---

## SCREEN 10 — SETTINGS (/settings)

Left section nav inside page: Appearance | Scoreboard | Account | Security

--- Appearance (Super Admin only) ---

- Section label: "Appearance"
- Section sub: "Customize the dashboard look and feel for all users."
- "Background Color" field:
  - Label: "Background Color"
  - Helper: "This sets the base background color for the entire dashboard. Changes apply immediately for all users."
  - Color picker input with hex input field beside it
  - 8 preset dark color swatches
  - Live preview: mini dashboard preview that updates instantly as color changes
  - Current value shown: "Current: [hex]"
- "Save Appearance" button
- On save: update settings table, apply --bg-base CSS variable globally, log UPDATE settings action

--- Scoreboard ---

- Section label: "Scoreboard Settings"
- Section sub: "Configure how the live scoreboard displays."
- "Top Players Count" field:
  - Label: "Top Players Count"
  - Helper: "Number of top players shown in the live scoreboard panel."
  - Number input (min: 1, max: 20, default from NEXT_PUBLIC_SCOREBOARD_N)
- "Scoreboard Title" field:
  - Label: "Scoreboard Title"
  - Helper: "Label shown above the live scoreboard panel."
  - Text input (default: "Top Players")
- "Save Scoreboard Settings" button
- On save: log UPDATE settings action

--- Account (Super Admin and Admin) ---

- Section label: "Account Settings"
- Section sub: "Update your personal information."
- "Full Name" text input (pre-filled)
- "Email Address" email input (pre-filled, helper: "Changing your email will require re-verification.")
- "Profile Picture":
  - Current avatar preview (circle)
  - "Upload Photo" button (accepts JPG, PNG, max 2MB)
  - "Remove" link
- "Save Account Info" button
- On save: log UPDATE admin action

--- Security ---

- Section label: "Security"
- Section sub: "Manage your password and active sessions."
- Change Password:
  - "Current Password" input (show/hide toggle)
  - "New Password" input (show/hide toggle) with strength indicator below: Weak / Fair / Strong / Very Strong
  - "Confirm New Password" input (show/hide toggle)
  - "Update Password" button
  - On save: log UPDATE admin (password reset) action
- Active Sessions:
  - Table columns: Device, Location, Last Active, Action
  - Current session row: "This device" label instead of Revoke
  - Other session rows: "Revoke" link
  - "Revoke All Other Sessions" button

---

## SCREEN 11 — PROFILE (/profile)

No right panel.

Profile header:
- Large avatar (initials or uploaded photo)
- "Change Photo" button
- Display name
- Email address
- Role badge ("SUPER ADMIN" or "ADMIN")
- "Member since [month year]"

Personal Information section:
- Section label: "Personal Information"
- Full Name (read-only display by default)
- Email (read-only display by default)
- Role (always read-only)
- Joined date (always read-only)
- "Edit Information" button → switches Full Name and Email to editable inputs
- "Save Changes" and "Cancel" buttons appear when in edit mode
- On save: log UPDATE admin action

Recent Login History section:
- Section label: "Recent Login History"
- Table columns: Date & Time | Device | IP Address | Status
- Status values: "✓ Success" or "✗ Failed"
- Maximum 10 rows shown

Footer: "Having issues? Contact your Super Admin."

---

## Global Behaviors (all screens)

Form validation (inline, below each field):
- Required: "This field is required."
- Invalid email: "Please enter a valid email address."
- Passwords do not match: "Passwords do not match."
- Number out of range: "Value must be between [min] and [max]."

Confirmation dialogs (before destructive actions):
- Title describes the action
- Body: explains consequence
- Buttons: "Cancel" (safe) and "[Action]" (destructive)

Loading states:
- Skeleton shimmer on all tables and cards while fetching
- Spinner on submit buttons while submitting

Empty states:
- Shown when a list returns 0 results
- Includes a label and helpful sub-text
- Includes action button where appropriate

Toast notifications:
- Position: bottom-right
- Success toast: on all successful mutations
- Error toast: on all failed mutations
- Auto-dismiss after 3 seconds
- Manual close button

Pagination:
- All tables: 20 rows per page
- Audit log: 50 rows per page
- Events grid: 9 cards per page
- Always shows total count and current range

Audit logging:
- Every mutation action logs to audit_logs (see AUDIT.md)
- Login and logout are also logged

Default disabled state:
- All new events are created with is_enabled = false
- All new rounds are created with is_enabled = false
- Super Admin must explicitly enable before admins can access

Real-time:
- Score cells update in real-time for all connected admins
- Admin presence shown in right panel and on score cells
- Field-level locking prevents two admins editing the same cell
