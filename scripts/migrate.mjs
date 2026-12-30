// @ts-check
// Applies everything in db/migrations once, in filename order.
//   *.sql  schema changes
//   *.mjs  data migrations: export default async (client) => {}
//          and optionally: export const enabled = () => boolean
// Then creates the first Super Admin if SEED_EMAIL and SEED_PASSWORD are set.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { connect } from './lib/db.mjs'
import { ensureSuperAdmin } from './lib/users.mjs'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations')
const client = await connect()

try {
  // Only one instance may migrate at a time (e.g. overlapping deploys).
  await client.query('select pg_advisory_lock(72610415)')
  await client.query(`create table if not exists _migrations (
    id serial primary key, filename text not null unique, run_at timestamptz not null default now())`)
  const done = new Set((await client.query('select filename from _migrations')).rows.map(r => r.filename))

  if (done.has('001_tables.sql')) {
    throw new Error('This is the old Supabase database. Point DATABASE_URL at a new, empty Postgres database.')
  }

  for (const file of readdirSync(dir).filter(f => /\.(sql|mjs)$/.test(f)).sort()) {
    if (done.has(file)) continue
    const path = join(dir, file)
    const migration = file.endsWith('.mjs') ? await import(pathToFileURL(path).href) : null
    if (migration?.enabled && !migration.enabled()) {
      console.log(`  off   ${file}`)
      continue
    }
    await client.query('begin')
    try {
      if (migration) await migration.default(client)
      else await client.query(readFileSync(path, 'utf8'))
      await client.query('insert into _migrations (filename) values ($1)', [file])
      await client.query('commit')
      console.log(`  done  ${file}`)
    } catch (err) {
      await client.query('rollback')
      throw new Error(`${file}: ${err instanceof Error ? err.message : err}`)
    }
  }

  await ensureSuperAdmin(client)
  console.log('Database is ready.')
} catch (err) {
  console.error('Migration failed:', err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await client.end()
}
