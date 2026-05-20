// @ts-check
// Creates the first Super Admin user in the Better Auth user table.
// Usage: node --env-file=.env.local scripts/seed-superadmin.mjs
import pg from 'pg'
import { randomBytes, scrypt } from 'node:crypto'

const { Client } = pg

const url = process.env.DATABASE_URL
if (!url) { console.error('ERROR: DATABASE_URL is not set in .env.local'); process.exit(1) }

const EMAIL    = process.env.SEED_EMAIL    ?? 'isuru1302@gmail.com'
const PASSWORD = process.env.SEED_PASSWORD ?? 'Change-me-123!'
const NAME     = process.env.SEED_NAME     ?? 'Super Admin'

// Matches Better Auth's exact scrypt config (N:16384, r:16, p:1, dkLen:64)
function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(16).toString('hex')
    scrypt(password.normalize('NFKC'), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 }, (err, key) => {
      if (err) reject(err)
      else resolve(`${salt}:${key.toString('hex')}`)
    })
  })
}

const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()

const { rows: existing } = await client.query(`SELECT id FROM "user" WHERE email = $1`, [EMAIL])
if (existing.length > 0) {
  console.log(`User ${EMAIL} already exists in Better Auth (id=${existing[0].id}). Nothing to do.`)
  await client.end(); process.exit(0)
}

const hash = await hashPassword(PASSWORD)
const userId = crypto.randomUUID()
const accountId = crypto.randomUUID()
const now = new Date()

await client.query('BEGIN')
try {
  await client.query(
    `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role, is_active)
     VALUES ($1,$2,$3,true,$4,$4,'super_admin',true)`,
    [userId, NAME, EMAIL, now]
  )
  await client.query(
    `INSERT INTO account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt") VALUES ($1,$2,'credential',$3,$4,$5,$5)`,
    [accountId, userId, userId, hash, now]
  )
  await client.query('COMMIT')
  console.log(`\nSuper Admin created:`)
  console.log(`  Email:    ${EMAIL}`)
  console.log(`  Password: ${PASSWORD}`)
  console.log(`\nChange the password after first login!`)
} catch (err) {
  await client.query('ROLLBACK')
  console.error('ERROR:', err.message)
  process.exit(1)
}

await client.end()
