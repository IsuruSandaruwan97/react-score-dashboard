import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { SettingsClient } from '@/components/settings/SettingsClient'

export default async function SettingsPage() {
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  const [{ data: settings }, { data: siteConfig }] = await Promise.all([
    supabase.from('settings').select('*').limit(1).single(),
    supabase.from('site_config').select('*').limit(1).single(),
  ])

  return <SettingsClient admin={admin as never} settings={settings as never} siteConfig={siteConfig as never} />
}
