import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { SettingsClient } from '@/components/settings/SettingsClient'

export default async function SettingsPage() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) redirect('/login')

  const supabase = createServiceClient()

  const [{ data: admin }, { data: settings }] = await Promise.all([
    supabase
      .from('user')
      .select('*')
      .eq('id', session.user.id)
      .single(),
    supabase
      .from('settings')
      .select('*')
      .limit(1)
      .single(),
  ])

  if (!admin) redirect('/login')

  return <SettingsClient admin={admin as never} settings={settings as never} />
}
