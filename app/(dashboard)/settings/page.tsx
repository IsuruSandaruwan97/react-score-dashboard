import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { SettingsClient } from '@/components/settings/SettingsClient'

export default async function SettingsPage() {
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  const { data: settings } = await supabase
    .from('settings')
    .select('*')
    .limit(1)
    .single()

  return <SettingsClient admin={admin as never} settings={settings as never} />
}
