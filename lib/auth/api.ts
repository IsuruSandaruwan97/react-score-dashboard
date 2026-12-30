import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { getDb } from '@/lib/db'

/**
 * Session for API routes. Returns null when signed out, and also when the
 * admin has been disabled, so an open session stops working immediately.
 */
export async function getActiveSession() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const { data: admin } = await getDb().from('user').select('is_active').eq('id', session.user.id).single()
  return admin?.is_active ? session : null
}
