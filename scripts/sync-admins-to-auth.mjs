// OBSOLETE — This script is no longer needed.
// The admins table has been merged into the Better Auth user table (migration 006_merge_admins.sql).
// All admin data (role, is_active, last_active_at, avatar_url) now lives directly on the "user" table.
// To create a new admin, use the BLOCKBOARD admin dashboard or scripts/seed-superadmin.mjs.
console.log('This script is obsolete. The admins table has been merged into the user table.')
console.log('Use the BLOCKBOARD admin dashboard to create new admins.')
process.exit(0)
