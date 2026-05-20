// @ts-check
import { readFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import pg from 'pg'

const { Client } = pg
const __dirname = dirname(fileURLToPath(import.meta.url))

const url = process.env.DATABASE_URL
if (!url) {
  console.error('ERROR: DATABASE_URL is not set in .env.local')
  process.exit(1)
}

const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } })

try {
  await client.connect()
} catch (err) {
  console.error('ERROR: Could not connect to database:', err.message)
  process.exit(1)
}

// Migration tracking table
await client.query(`
  CREATE TABLE IF NOT EXISTS _migrations (
    id       SERIAL PRIMARY KEY,
    filename TEXT NOT NULL UNIQUE,
    run_at   TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`)

// Files already applied
const { rows: done } = await client.query('SELECT filename FROM _migrations ORDER BY filename')
const ran = new Set(done.map(r => r.filename))

// Collect and sort SQL files
const migrationsDir = join(__dirname, '..', 'supabase', 'migrations')
const files = readdirSync(migrationsDir)
  .filter(f => f.endsWith('.sql'))
  .sort()

console.log(`\nBLOCKBOARD — database migrations\n`)

let applied = 0
for (const file of files) {
  if (ran.has(file)) {
    console.log(`  skip  ${file}`)
    continue
  }

  const sql = readFileSync(join(migrationsDir, file), 'utf8')

  await client.query('BEGIN')
  try {
    await client.query(sql)
    await client.query('INSERT INTO _migrations (filename) VALUES ($1)', [file])
    await client.query('COMMIT')
    console.log(`  done  ${file}`)
    applied++
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(`  FAIL  ${file}`)
    console.error(`        ${err.message}`)
    await client.end()
    process.exit(1)
  }
}

await client.end()

if (applied === 0) {
  console.log('\nAll migrations already applied. Nothing to do.')
} else {
  console.log(`\n${applied} migration(s) applied successfully.`)
}
