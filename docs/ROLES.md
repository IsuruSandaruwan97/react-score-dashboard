# ROLES.md — Roles & Access Control

## Roles

Two roles exist: `super_admin` and `admin`.
Stored in `admins.role` column.

---

## Super Admin — Full Privileges

### Events
- Create events
- Edit events (name, description, banner color, rounds, criteria, player fields)
- Enable / disable events
- Delete events (if needed)
- View all events

### Rounds
- Enable / disable individual rounds within an event
- Edit scoring criteria (add, edit, remove) per round

### Players
- Add single player to any event
- Bulk upload players via Excel to any event
- Edit any player record
- Delete any player record
- View all players across all events

### Scores
- Enter and edit scores for any player, any round
- Export scores as Excel

### Admins
- Create new admin accounts
- Enable / disable admin accounts
- Edit admin name
- Reset admin password
- View all admins

### Settings
- Change dashboard background color (applies sitewide)
- Change scoreboard top N count
- Change scoreboard title
- Update own account info
- Change own password
- View and revoke active sessions

### Audit Log
- View all audit log entries (all users, all actions)
- Filter and export audit log

---

## Admin — Limited Privileges

### Events
- View enabled events only
- Cannot create, edit, enable, disable, or delete events

### Rounds
- View enabled rounds only
- Cannot enable or disable rounds
- Cannot edit scoring criteria

### Players
- Add single player to any enabled event
- Bulk upload players to any enabled event
- Edit player records
- Cannot delete players

### Scores
- Enter and edit scores for any player in any enabled round
- Cannot export scores

### Admins
- No access to Admin Management page
- Cannot create, view, edit, or manage other admins

### Settings
- No access to Appearance settings
- No access to Scoreboard settings
- Can update own account info (Account section only)
- Can change own password (Security section only)

### Audit Log
- Can view audit log (own entries and general event activity)
- Cannot export audit log

---

## Access Control Implementation

### Middleware (middleware.ts)
- All routes under `/dashboard/*` require an active session
- Redirect to `/login` if no session
- After session check, verify `admins.is_active = true`
- If `is_active = false`, sign out and redirect to `/login` with message

### Route-Level Checks
Apply in both Server Components and API routes:

```ts
// Example pattern
const admin = await getCurrentAdmin(supabase)

if (!admin) redirect('/login')
if (!admin.is_active) redirect('/login')
if (admin.role !== 'super_admin') redirect('/dashboard')
```

Pages that are Super Admin only:
- `/dashboard/events/create`
- `/dashboard/events/[id]/edit`
- `/dashboard/admins`
- Settings — Appearance section
- Settings — Scoreboard section

### UI-Level Checks
Hide elements that the current role cannot use:
- "Create Event" button — Super Admin only
- Enable/Disable toggles on events and rounds — Super Admin only
- "Edit Event" button — Super Admin only
- "Delete" actions on players — Super Admin only
- "Admins" sidebar nav item — Super Admin only
- "Export" buttons — Super Admin only
- Settings sections Appearance and Scoreboard — Super Admin only

Do not just hide — also protect at the API/server level.

### Disabled Admin Handling
If `is_active = false` on the `admins` row:
- The admin cannot log in
- If already logged in when disabled: on next request, middleware detects `is_active = false`, revokes session, redirects to `/login`
- Show message on login page: "Your account has been disabled. Contact your Super Admin."

---

## Role Check Helper

```ts
// lib/auth/roles.ts

export function isSuperAdmin(admin: Admin): boolean {
  return admin.role === 'super_admin'
}

export function isAdmin(admin: Admin): boolean {
  return admin.role === 'admin'
}

export function requireSuperAdmin(admin: Admin): void {
  if (!isSuperAdmin(admin)) {
    throw new Error('Unauthorized: Super Admin access required')
  }
}
```

---

## Important Rules

- Role checks must happen on the server — never trust client-side role state alone
- Super Admin can never be disabled by another admin — only by another Super Admin
- There must always be at least one active Super Admin in the system
- Admins cannot change their own role
