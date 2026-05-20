import { requireSuperAdmin } from '@/lib/auth/server'
import { AdminsClient } from '@/components/admins/AdminsClient'

export default async function AdminsPage() {
  const admin = await requireSuperAdmin()

  return <AdminsClient currentAdmin={admin} />
}
