// @ts-check
import pg from 'pg'
import { getSchema } from '../node_modules/better-auth/dist/db/get-schema.mjs'

const { Client } = pg

const url = process.env.DATABASE_URL
if (!url) {
  console.error('ERROR: DATABASE_URL is not set in .env.local')
  process.exit(1)
}

// Minimal config matching lib/auth/index.ts
const schema = getSchema({
  database: { type: 'postgresql', url },
  secret: process.env.BETTER_AUTH_SECRET ?? 'x',
  emailAndPassword: { enabled: true, sendResetPassword: async () => {} },
  socialProviders: {},
})

/** @param {'string'|'boolean'|'date'|'number'|string} type */
function toSql(type) {
  if (type === 'string') return 'TEXT'
  if (type === 'boolean') return 'BOOLEAN'
  if (type === 'date') return 'TIMESTAMP'
  if (type === 'number') return 'INTEGER'
  return 'TEXT'
}

const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
try {
  await client.connect()
} catch (err) {
  console.error('ERROR: Could not connect to database:', err.message)
  process.exit(1)
}

console.log('\nBLOCKBOARD — Better Auth migrations\n')

let changes = 0

for (const [tableName, table] of Object.entries(schema)) {
  // Check if table exists
  const { rows } = await client.query(
    `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1`,
    [tableName]
  )

  if (rows.length === 0) {
    // Build CREATE TABLE
    const cols = [`"id" TEXT PRIMARY KEY`]

    for (const [, def] of Object.entries(table.fields)) {
      const col = def.fieldName
      const sqlType = toSql(def.type)
      const notNull = def.required !== false ? ' NOT NULL' : ''
      const unique = def.unique ? ' UNIQUE' : ''
      let refClause = ''
      if (def.references) {
        refClause = ` REFERENCES "${def.references.model}"("id") ON DELETE CASCADE`
      }
      let defaultClause = ''
      if (def.defaultValue !== undefined && def.defaultValue !== null) {
        if (def.type === 'boolean') defaultClause = ` DEFAULT ${def.defaultValue}`
        else if (def.type === 'date') defaultClause = ' DEFAULT now()'
      }
      cols.push(`"${col}" ${sqlType}${notNull}${unique}${defaultClause}${refClause}`)
    }

    const sql = `CREATE TABLE "${tableName}" (\n  ${cols.join(',\n  ')}\n)`
    await client.query(sql)
    console.log(`  done  CREATE TABLE "${tableName}"`)
    changes++
  } else {
    // Table exists — check for missing columns
    const { rows: existingCols } = await client.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`,
      [tableName]
    )
    const existing = new Set(existingCols.map(r => r.column_name))

    for (const [, def] of Object.entries(table.fields)) {
      const col = def.fieldName
      if (!existing.has(col)) {
        const sqlType = toSql(def.type)
        const notNull = def.required !== false ? ' NOT NULL' : ''
        let defaultClause = ''
        if (def.type === 'boolean') defaultClause = ' DEFAULT false'
        else if (def.type === 'date') defaultClause = ' DEFAULT now()'
        else if (sqlType === 'TEXT') defaultClause = " DEFAULT ''"
        else defaultClause = ' DEFAULT 0'
        await client.query(`ALTER TABLE "${tableName}" ADD COLUMN "${col}" ${sqlType}${notNull}${defaultClause}`)
        console.log(`  done  ALTER TABLE "${tableName}" ADD COLUMN "${col}"`)
        changes++
      }
    }

  }
}

await client.end()

if (changes === 0) {
  console.log('All auth tables already up to date. Nothing to do.')
} else {
  console.log(`\n${changes} change(s) applied successfully.`)
}
