// @ts-check
import { randomBytes, randomUUID, scrypt } from 'node:crypto'

/** Same scrypt parameters as Better Auth. @param {string} password @returns {Promise<string>} */
export function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(16).toString('hex')
    scrypt(password.normalize('NFKC'), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 }, (err, key) =>
      err ? reject(err) : resolve(`${salt}:${key.toString('hex')}`))
  })
}

/**
 * Create a login with a password that is already hashed.
 * @param {import('pg').Client} client
 * @param {{ name: string, email: string, role: 'admin' | 'super_admin', passwordHash: string, isActive?: boolean, lastActiveAt?: Date | null }} user
 * @returns {Promise<string>} the user id
 */
export async function createUser(client, { name, email, role, passwordHash, isActive = true, lastActiveAt = null }) {
  const id = randomUUID()
  await client.query(
    `insert into "user" (id, name, email, "emailVerified", role, is_active, last_active_at) values ($1, $2, $3, true, $4, $5, $6)`,
    [id, name, email.toLowerCase(), role, isActive, lastActiveAt])
  await client.query(
    `insert into account (id, "accountId", "providerId", "userId", password) values ($1, $2, 'credential', $2, $3)`,
    [randomUUID(), id, passwordHash])
  return id
}

/** Create the Super Admin from SEED_* variables, unless that email exists. @param {import('pg').Client} client */
export async function ensureSuperAdmin(client) {
  const { SEED_EMAIL: email, SEED_PASSWORD: password, SEED_NAME: name } = process.env
  if (!email || !password) return
  if (password.length < 8) throw new Error('SEED_PASSWORD must be at least 8 characters')
  const { rowCount } = await client.query('select 1 from "user" where email = $1', [email.toLowerCase()])
  if (rowCount) return
  await client.query('begin')
  try {
    await createUser(client, { name: name || 'Super Admin', email, role: 'super_admin', passwordHash: await hashPassword(password) })
    await client.query('commit')
  } catch (err) {
    await client.query('rollback')
    throw err
  }
  console.log(`Super Admin created: ${email}`)
}
