import { Suspense } from 'react'
import { createServiceClient } from '@/lib/supabase/server'
import { LoginClient } from '@/components/auth/LoginClient'
import type { SiteConfig } from '@/types'

export default async function LoginPage() {
  const supabase = createServiceClient()

  const [
    { data: siteConfig },
    { count: eventsCount },
    { count: playersCount },
    { count: adminsCount },
  ] = await Promise.all([
    supabase.from('site_config').select('*').limit(1).single(),
    supabase.from('events').select('*', { count: 'exact', head: true }),
    supabase.from('players').select('*', { count: 'exact', head: true }),
    supabase.from('user').select('*', { count: 'exact', head: true }).eq('is_active', true),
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
