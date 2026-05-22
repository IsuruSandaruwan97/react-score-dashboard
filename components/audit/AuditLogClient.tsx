'use client'

import { Fragment, useCallback, useEffect, useState, useRef } from 'react'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'
import { Icon } from '@/components/ui/icons'
import { ActionTag } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getAvatarColor, getInitials } from '@/lib/utils'

type AuditAction = 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'DELETE' | 'ENABLE' | 'DISABLE' | 'UPLOAD' | 'EXPORT'

interface AuditLog {
  id: string
  admin_id: string | null
  admin_name: string
  admin_role: string
  action: AuditAction
  target_type: string | null
  target_id: string | null
  details: string
  ip_address: string | null
  created_at: string
}

const PAGE_SIZE = 10
const ACTION_OPTIONS = ['', 'LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE', 'ENABLE', 'DISABLE', 'UPLOAD', 'EXPORT']

export function AuditLogClient({
  admin,
  initialLogs = [],
  initialTotal = 0,
  initialTodayCount = 0,
  initialWeekCount = 0,
  initialActionCounts = {},
}: {
  admin: { id: string; role: string; name: string }
  initialLogs?: AuditLog[]
  initialTotal?: number
  initialTodayCount?: number
  initialWeekCount?: number
  initialActionCounts?: Record<string, number>
}) {
  const hasServerData = initialLogs.length > 0 || initialTotal > 0 || Object.keys(initialActionCounts).length > 0
  const { toast } = useToast()
  const [logs, setLogs] = useState<AuditLog[]>(hasServerData ? initialLogs : [])
  const [total, setTotal] = useState(hasServerData ? initialTotal : 0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(!hasServerData)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [todayCount, setTodayCount] = useState(hasServerData ? initialTodayCount : 0)
  const [weekCount, setWeekCount] = useState(hasServerData ? initialWeekCount : 0)
  const [actionCounts, setActionCounts] = useState<Record<string, number>>(hasServerData ? initialActionCounts : {})
  const skipInitialFetch = useRef(hasServerData)

  const isSuperAdmin = admin.role === 'super_admin'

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

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false
      return
    }
    fetchLogs()
  }, [fetchLogs])
  useEffect(() => { setPage(1) }, [search, actionFilter, roleFilter, startDate, endDate])

  const hasFilters = search || actionFilter !== 'all' || roleFilter !== 'all' || startDate || endDate

  function clearFilters() {
    setSearch('')
    setActionFilter('all')
    setRoleFilter('all')
    setStartDate('')
    setEndDate('')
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
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card tight" style={{ padding: 14 }}>
          <div className="col" style={{ gap: 10 }}>
            <div className="bb-search" style={{ padding: '8px 14px', maxWidth: 'none' }}>
              <Icon name="search" size={16} />
              <input placeholder="Search user or action..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <select className="select" value={actionFilter} onChange={e => setActionFilter(e.target.value)} style={{ width: 160 }}>
                <option value="all">All Actions</option>
                {ACTION_OPTIONS.filter(Boolean).map(a => <option key={a} value={a}>{a}</option>)}
              </select>
              <select className="select" value={roleFilter} onChange={e => setRoleFilter(e.target.value)} style={{ width: 150 }}>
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
                <button className="btn ghost sm" onClick={clearFilters}>
                  <Icon name="x" size={12} /> Clear
                </button>
              )}
              {isSuperAdmin && (
                <button className="btn ghost sm" onClick={exportLog}>
                  <Icon name="download" size={12} /> Export
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                <th style={{ width: 160 }} className="hide-mobile">Timestamp</th>
                <th>User</th>
                <th style={{ width: 110 }}>Action</th>
                <th>Details</th>
                <th style={{ width: 130 }} className="hide-mobile">IP Address</th>
              </tr>
            </thead>
            {loading ? <TableSkeleton rows={8} cols={5} /> : (
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 40 }}>No log entries match your filters.</td></tr>
                ) : logs.map(log => (
                  <Fragment key={log.id}>
                    <tr onClick={() => setExpandedId(expandedId === log.id ? null : log.id)} style={{ cursor: 'pointer' }}>
                      <td className="mono muted hide-mobile" style={{ fontSize: 11.5 }}>{format(new Date(log.created_at), 'MMM d, yyyy HH:mm:ss')}</td>
                      <td>
                        <div className="row" style={{ gap: 10 }}>
                          <div className={`avatar ${getAvatarColor(log.admin_name)}`} style={{ width: 28, height: 28, fontSize: 10 }}>{getInitials(log.admin_name)}</div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{log.admin_name}</div>
                            <div style={{ fontSize: 10, color: log.admin_role === 'super_admin' ? 'var(--voxel)' : 'var(--sky)', fontWeight: 700, letterSpacing: '0.06em', marginTop: 2 }}>
                              {log.admin_role === 'super_admin' ? 'SUPER' : 'ADMIN'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td><ActionTag action={log.action} /></td>
                      <td style={{ fontSize: 12.5 }}>{log.details}</td>
                      <td className="mono muted hide-mobile" style={{ fontSize: 11.5 }}>{log.ip_address ?? '---'}</td>
                    </tr>
                    {expandedId === log.id && (
                      <tr>
                        <td colSpan={5} style={{ background: 'var(--surface-soft)', padding: 18 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                            <DetailKV k="Full Timestamp" v={`${format(new Date(log.created_at), 'MMM d, yyyy HH:mm:ss')} UTC`} />
                            <DetailKV k="Target" v={log.target_type ?? '---'} />
                            <DetailKV k="Admin ID" v={log.admin_id ?? 'N/A'} />
                            <DetailKV k="IP Address" v={log.ip_address ?? '---'} />
                          </div>
                          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                            <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>Full action details</div>
                            <div style={{ fontSize: 13 }}>{log.details}</div>
                          </div>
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

      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Activity Summary</h3></div>
          <div className="col" style={{ gap: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', padding: 14, background: 'rgba(236,87,81,0.12)', borderRadius: 12 }}>
              <div>
                <div className="muted" style={{ fontSize: 11 }}>Today</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--coral)' }}>{todayCount}</div>
              </div>
              <Icon name="bolt" size={32} style={{ color: 'var(--coral)', opacity: 0.5 }} />
            </div>
            <div className="row" style={{ justifyContent: 'space-between', padding: 14, background: 'var(--surface-soft)', borderRadius: 12 }}>
              <div>
                <div className="muted" style={{ fontSize: 11 }}>This Week</div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>{weekCount}</div>
              </div>
              <Icon name="calendar" size={32} style={{ color: 'var(--text-3)' }} />
            </div>
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h"><h3>By Action Type</h3></div>
          <div className="col" style={{ gap: 8 }}>
            {ACTION_OPTIONS.filter(Boolean).filter(a => (actionCounts[a] ?? 0) > 0).map(a => (
              <div key={a} className="row" style={{ justifyContent: 'space-between' }}>
                <ActionTag action={a as AuditAction} />
                <b style={{ fontSize: 13 }}>{actionCounts[a] ?? 0}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function DetailKV({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="muted" style={{ fontSize: 11, marginBottom: 2 }}>{k}</div>
      <div style={{ fontSize: 13 }} className="mono">{v}</div>
    </div>
  )
}
