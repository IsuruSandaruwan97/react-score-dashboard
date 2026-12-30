import { Suspense } from 'react'
import { getDb } from '@/lib/db'
import { LoginClient } from '@/components/auth/LoginClient'
import type { SiteConfig } from '@/types'

export default async function LoginPage() {
  const db = getDb()

  const [
    { data: siteConfig },
    { count: eventsCount },
    { count: playersCount },
    { count: adminsCount },
  ] = await Promise.all([
    db.from('site_config').select('*').limit(1).single(),
    db.from('events').select('*', { count: 'exact', head: true }),
    db.from('players').select('*', { count: 'exact', head: true }),
    db.from('user').select('*', { count: 'exact', head: true }).eq('is_active', true),
  ])

  return (
    <Suspense>
      <LoginClient
        siteConfig={siteConfig as SiteConfig | null}
        stats={{
          events: eventsCount ?? 0,
          players: playersCount ?? 0,
          admins: adminsCount ?? 0,
        }}
      />
    </Suspense>
  )
}
