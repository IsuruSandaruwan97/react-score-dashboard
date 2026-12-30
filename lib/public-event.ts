import { getDb } from '@/lib/db'

/** Name shown on the public scoreboard: the newest enabled event. */
export async function getCurrentEventName(): Promise<string> {
  const { data } = await getDb()
    .from('events').select('name').eq('is_enabled', true)
    .order('created_at', { ascending: false }).limit(1)
  return data?.[0]?.name ?? ''
}
