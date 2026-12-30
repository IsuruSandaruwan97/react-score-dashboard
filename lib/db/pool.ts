import { Pool } from 'pg'

const globalForPool = globalThis as typeof globalThis & { __pgPool?: Pool }

function createPool() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    // Postgres on the same private Docker network has no TLS; opt in for remote databases.
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  })
  // Without a listener, an idle connection dropping (e.g. a database restart) kills the process.
  pool.on('error', err => console.error('Postgres pool error:', err.message))
  return pool
}

/** One pool per process, shared by the app queries and Better Auth. */
export const pool = (globalForPool.__pgPool ??= createPool())
