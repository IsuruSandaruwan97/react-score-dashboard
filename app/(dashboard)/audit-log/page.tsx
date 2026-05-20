import { requireCurrentAdmin } from '@/lib/auth/server'
import { AuditLogClient } from '@/components/audit/AuditLogClient'

export default async function AuditLogPage() {
  const admin = await requireCurrentAdmin()

  return <AuditLogClient admin={admin} />
}
