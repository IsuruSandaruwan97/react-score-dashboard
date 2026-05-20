'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Icon } from '@/components/ui/icons'
import { Badge, ActionTag } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { format, startOfDay, endOfDay, startOfWeek } from 'date-fns'
import * as XLSX from 'xlsx'

type AuditAction = 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'DELETE' | 'ENABLE' | 'DISABLE' | 'UPLOAD' | 'EXPORT'

interface AuditLog {
  id: string; admin_id: string | null; admin_name: string; admin_role: string
  action: AuditAction; target_type: string | null; target_id: string | null
  details: string; ip_address: string | null; created_at: string
}

const PAGE_SIZE = 50
const ACTION_OPTIONS = ['', 'LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE', 'ENABLE', 'DISABLE', 'UPLOAD', 'EXPORT']

export function AuditLogClient({ admin }: { admin: { id: string; role: string; name: string } }) {
  const { toast } = useToast()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const isSuperAdmin = admin.role === 'super_admin'

  // Stats
  const [todayCount, setTodayCount] = useState(0)
  const [weekCount, setWeekCount] = useState(0)
  const [actionCounts, setActionCounts] = useState<Record<string, number>>({})

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    let query = supabase
      .from('audit_logs')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)
    if (search) query = query.or(`details.ilike.%${search}%,admin_name.ilike.%${search}%`)
    if (actionFilter) query = query.eq('action', actionFilter)
    if (roleFilter) query = query.eq('admin_role', roleFilter)
    if (startDate) query = query.gte('created_at', new Date(startDate).toISOString())
    if (endDate) query = query.lte('created_at', endOfDay(new Date(endDate)).toISOString())
    const { data, count } = await query
    setLogs(data ?? [])
    setTotal(count ?? 0)
    setLoading(false)
  }, [page, search, actionFilter, roleFilter, startDate, endDate])

  const fetchStats = useCallback(async () => {
    const supabase = createClient()
    const todayStart = startOfDay(new Date()).toISOString()
    const weekStart = startOfWeek(new Date()).toISOString()
    const [{ count: tc }, { count: wc }, { data: all }] = await Promise.all([
      supabase.from('audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', todayStart),
      supabase.from('audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', weekStart),
      supabase.from('audit_logs').select('action'),
    ])
    setTodayCount(tc ?? 0)
    setWeekCount(wc ?? 0)
    const counts: Record<string, number> = {}
    for (const row of (all ?? [])) {
      counts[row.action] = (counts[row.action] ?? 0) + 1
    }
    setActionCounts(counts)
  }, [])

  useEffect(() => { fetchLogs() }, [fetchLogs])
  useEffect(() => { fetchStats() }, [fetchStats])
  useEffect(() => { setPage(1) }, [search, actionFilter, roleFilter, startDate, endDate])

  const hasFilters = search || actionFilter || roleFilter || startDate || endDate
  function clearFilters() {
    setSearch(''); setActionFilter(''); setRoleFilter(''); setStartDate(''); setEndDate('')
  }

  function exportLog() {
    const ws = XLSX.utils.json_to_sheet(logs.map(l => ({
      Timestamp: format(new Date(l.created_at), 'MMM d, yyyy HH:mm:ss'),
      User: l.admin_name,
      Role: l.admin_role,
      Action: l.action,
      Details: l.details,
      'IP Address': l.ip_address ?? '',
    })))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Audit Log')
    XLSX.writeFile(wb, `audit-log-${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
    fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'EXPORT', targetType: 'audit_log', details: 'Exported audit log' }),
    })
    toast('Audit log exported!')
  }

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 18 }}>
        {/* Filters */}
        <div className="col" style={{ gap: 10 }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <div className="bb-search" style={{ flex: 1, minWidth: 200 }}>
              <Icon name="search" size={16} />
              <input placeholder="Search by user or details..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="select" value={actionFilter} onChange={e => setActionFilter(e.target.value)} style={{ width: 160 }}>
              <option value="">All Actions</option>
              {ACTION_OPTIONS.filter(Boolean).map(a => <option key={a} value={a}>{a}</option>)}
            </select>
            <select className="select" value={roleFilter} onChange={e => setRoleFilter(e.target.value)} style={{ width: 160 }}>
              <option value="">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <input className="input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ width: 160 }} />
            <input className="input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ width: 160 }} />
            {hasFilters && (
              <button className="btn ghost sm" onClick={clearFilters}>Clear Filters</button>
            )}
            {isSuperAdmin && (
              <button className="btn sm ghost" style={{ marginLeft: 'auto' }} onClick={exportLog}>
                <Icon name="download" size={14} /> Export Log
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Role</th>
                <th>Action</th>
                <th>Details</th>
                <th>IP Address</th>
              </tr>
            </thead>
            {loading ? <TableSkeleton rows={8} cols={6} /> : (
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-3)', padding: '40px 0' }}>No log entries found.</td></tr>
                ) : logs.map(log => (
                  <>
                    <tr key={log.id} style={{ cursor: 'pointer', background: expandedId === log.id ? 'rgba(255,255,255,0.03)' : undefined }} onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
                      <td className="mono">{format(new Date(log.created_at), 'MMM d, yyyy HH:mm:ss')}</td>
                      <td>
                        <div className="row" style={{ gap: 8 }}>
                          <div className={`avatar ${getAvatarColor(log.admin_name)}`} style={{ width: 26, height: 26, fontSize: 10 }}>{getInitials(log.admin_name)}</div>
                          <span style={{ fontSize: 13 }}>{log.admin_name}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${log.admin_role === 'super_admin' ? '' : 'sky'}`} style={{ fontSize: 10 }}>
                          {log.admin_role === 'super_admin' ? 'Super Admin' : 'Admin'}
                        </span>
                      </td>
                      <td><ActionTag action={log.action} /></td>
                      <td style={{ fontSize: 13, color: 'var(--text-2)', maxWidth: 300 }}>{log.details}</td>
                      <td className="mono muted">{log.ip_address ?? '—'}</td>
                    </tr>
                    {expandedId === log.id && (
                      <tr key={`${log.id}-expand`} style={{ background: 'var(--surface-soft)' }}>
                        <td colSpan={6} style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-3)' }}>
                          <b>Target:</b> {log.target_type ?? '—'} {log.target_id ? `(${log.target_id})` : ''} &nbsp;|&nbsp;
                          <b>Admin ID:</b> {log.admin_id ?? 'N/A'} &nbsp;|&nbsp;
                          <b>Full Details:</b> {log.details}
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            )}
          </table>
        </div>
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      </div>

      {/* Right panel */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Action Breakdown</h3></div>
          <div className="col" style={{ gap: 8 }}>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
              <span className="muted">Today</span><b>{todayCount}</b>
            </div>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
              <span className="muted">This Week</span><b>{weekCount}</b>
            </div>
            <div className="divider" />
            {ACTION_OPTIONS.filter(Boolean).map(a => (
              <div key={a} className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                <ActionTag action={a as AuditAction} />
                <b style={{ color: 'var(--text-2)' }}>{actionCounts[a] ?? 0}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
