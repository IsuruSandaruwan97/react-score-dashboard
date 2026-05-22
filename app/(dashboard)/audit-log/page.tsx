import { requireCurrentAdmin } from '@/lib/auth/server'
import { createServiceClient } from '@/lib/supabase/server'
import { AuditLogClient } from '@/components/audit/AuditLogClient'
import type { AuditLog } from '@/types'

const PAGE_SIZE = 10

export default async function AuditLogPage() {
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
  const day = now.getDay()
  const diffToMonday = (day + 6) % 7
  const weekStartDate = new Date(now)
  weekStartDate.setDate(now.getDate() - diffToMonday)
  weekStartDate.setHours(0, 0, 0, 0)
  const weekStart = weekStartDate.toISOString()

  const isSuperAdmin = admin.role === 'super_admin'

  let logsQuery = supabase.from('audit_logs').select('*', { count: 'exact' })
  let todayQuery = supabase.from('audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', todayStart)
  let weekQuery = supabase.from('audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', weekStart)
  let actionsQuery = supabase.from('audit_logs').select('action')

  if (!isSuperAdmin) {
    logsQuery = logsQuery.eq('admin_id', admin.id)
    todayQuery = todayQuery.eq('admin_id', admin.id)
    weekQuery = weekQuery.eq('admin_id', admin.id)
    actionsQuery = actionsQuery.eq('admin_id', admin.id)
  }

  logsQuery = logsQuery.order('created_at', { ascending: false }).range(0, PAGE_SIZE - 1)

  const [
    { data: logs, count: total },
    { count: todayCount },
    { count: weekCount },
    { data: actionRows },
  ] = await Promise.all([logsQuery, todayQuery, weekQuery, actionsQuery])

  const actionCounts: Record<string, number> = {}
  for (const row of actionRows ?? []) {
    const action = (row as { action: string }).action
    actionCounts[action] = (actionCounts[action] ?? 0) + 1
  }

  return (
    <AuditLogClient
      admin={admin}
      initialLogs={(logs ?? []) as AuditLog[]}
      initialTotal={total ?? 0}
      initialTodayCount={todayCount ?? 0}
      initialWeekCount={weekCount ?? 0}
      initialActionCounts={actionCounts}
    />
  )
}
