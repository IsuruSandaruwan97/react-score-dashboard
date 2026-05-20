'use client'

import { useState, useEffect, useCallback } from 'react'
import { Fragment } from 'react'
import { Icon } from '@/components/ui/icons'
import { Badge, ActionTag } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'

type AuditAction = 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'DELETE' | 'ENABLE' | 'DISABLE' | 'UPLOAD' | 'EXPORT'

interface AuditLog {
  id: string; admin_id: string | null; admin_name: string; admin_role: string
  action: AuditAction; target_type: string | null; target_id: string | null
  details: string; ip_address: string | null; created_at: string
}

const PAGE_SIZE = 10
const ACTION_OPTIONS = ['', 'LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE', 'ENABLE', 'DISABLE', 'UPLOAD', 'EXPORT']

export function AuditLogClient({ admin }: { admin: { id: string; role: string; name: string } }) {
  const { toast } = useToast()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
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
    try {
      const q = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        includeStats: '1',
      })
      if (search.trim()) q.set('search', search.trim())
      if (actionFilter !== 'all') q.set('action', actionFilter)
      if (roleFilter !== 'all') q.set('role', roleFilter)
      if (startDate) q.set('startDate', startDate)
      if (endDate) q.set('endDate', endDate)

      const res = await fetch(`/api/audit?${q.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load audit logs')

      setLogs((json.logs ?? []) as AuditLog[])
      setTotal((json.total ?? 0) as number)
      setTodayCount((json.todayCount ?? 0) as number)
      setWeekCount((json.weekCount ?? 0) as number)
      setActionCounts((json.actionCounts ?? {}) as Record<string, number>)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load audit logs', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, search, actionFilter, roleFilter, startDate, endDate, toast])

  useEffect(() => { fetchLogs() }, [fetchLogs])
  useEffect(() => { setPage(1) }, [search, actionFilter, roleFilter, startDate, endDate])

  const hasFilters = search || actionFilter !== 'all' || roleFilter !== 'all' || startDate || endDate
  function clearFilters() {
    setSearch(''); setActionFilter('all'); setRoleFilter('all'); setStartDate(''); setEndDate('')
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
        <div className="bb-card tight" style={{ padding: 14 }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <div className="bb-search" style={{ padding: '8px 14px', maxWidth: 'none', flex: 1, minWidth: 220 }}>
              <Icon name="search" size={16} />
              <input placeholder="Search user or action..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="select" value={actionFilter} onChange={e => setActionFilter(e.target.value)} style={{ width: 160 }}>
              <option value="all">All Actions</option>
              {ACTION_OPTIONS.filter(Boolean).map(a => <option key={a} value={a}>{a}</option>)}
            </select>
            <select className="select" value={roleFilter} onChange={e => setRoleFilter(e.target.value)} style={{ width: 160 }}>
              <option value="all">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
            </select>
            <input
              className="input"
              type={startDate ? 'date' : 'text'}
              placeholder="Start date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              onFocus={e => { e.currentTarget.type = 'date' }}
              onBlur={e => { if (!e.currentTarget.value) e.currentTarget.type = 'text' }}
              style={{ width: 130 }}
            />
            <input
              className="input"
              type={endDate ? 'date' : 'text'}
              placeholder="End date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              onFocus={e => { e.currentTarget.type = 'date' }}
              onBlur={e => { if (!e.currentTarget.value) e.currentTarget.type = 'text' }}
              style={{ width: 130 }}
            />
            <div className="spacer" />
            {hasFilters && (
              <button className="btn ghost sm" onClick={clearFilters}>Clear Filters</button>
            )}
            {isSuperAdmin && (
              <button className="btn sm ghost" onClick={exportLog}>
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
                  <Fragment key={log.id}>
                    <tr style={{ cursor: 'pointer', background: expandedId === log.id ? 'rgba(255,255,255,0.03)' : undefined }} onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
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
                      <tr style={{ background: 'var(--surface-soft)' }}>
                        <td colSpan={6} style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-3)' }}>
                          <b>Target:</b> {log.target_type ?? '—'} {log.target_id ? `(${log.target_id})` : ''} &nbsp;|&nbsp;
                          <b>Admin ID:</b> {log.admin_id ?? 'N/A'} &nbsp;|&nbsp;
                          <b>Full Details:</b> {log.details}
                        </td>
                      </tr>
                    )}
                  </Fragment>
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
