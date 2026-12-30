// @ts-check
import pg from 'pg'

const ATTEMPTS = 15

/** Connect to DATABASE_URL, waiting for the database to come up on a fresh deploy. */
export async function connect() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    console.error('DATABASE_URL is not set')
    process.exit(1)
  }
  const ssl = process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined
  for (let attempt = 1; ; attempt++) {
    const client = new pg.Client({ connectionString, ssl })
    try {
      await client.connect()
      return client
    } catch (err) {
      await client.end().catch(() => {})
      const code = /** @type {{ code?: string }} */ (err).code ?? ''
      const starting = ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', '57P03'].includes(code)
      if (!starting || attempt === ATTEMPTS) {
        console.error('Could not connect to the database:', err instanceof Error ? err.message || code : err)
        process.exit(1)
      }
      console.log(`Waiting for the database (${attempt}/${ATTEMPTS})...`)
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }
}
