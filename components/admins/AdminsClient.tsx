'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Icon } from '@/components/ui/icons'
import { Badge } from '@/components/ui/badge'
import { Toggle } from '@/components/ui/toggle'
import { Modal, ConfirmModal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import type { AdminInvite } from '@/types'

interface Admin { id: string; name: string; email: string; role: string; is_active: boolean; last_active_at: string | null; createdAt: string }

const PAGE_SIZE = 20

export function AdminsClient({
  currentAdmin,
  initialAdmins = [],
  initialTotal = 0,
  initialActiveCount = 0,
  initialDisabledCount = 0,
  initialRecentlyActive = [],
  initialPendingInvites = [],
}: {
  currentAdmin: { id: string; role: string; name: string }
  initialAdmins?: Admin[]
  initialTotal?: number
  initialActiveCount?: number
  initialDisabledCount?: number
  initialRecentlyActive?: Admin[]
  initialPendingInvites?: AdminInvite[]
}) {
  const hasServerData = initialAdmins.length > 0 || initialTotal > 0
  const { toast } = useToast()
  const [admins, setAdmins] = useState<Admin[]>(hasServerData ? initialAdmins : [])
  const [total, setTotal] = useState(hasServerData ? initialTotal : 0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(!hasServerData)
  const skipInitialFetch = useRef(hasServerData)

  // Add modal
  const [addOpen, setAddOpen] = useState(false)
  const [addName, setAddName] = useState('')
  const [addEmail, setAddEmail] = useState('')
  const [addRole, setAddRole] = useState<'admin' | 'super_admin'>('admin')
  const [addErrors, setAddErrors] = useState<Record<string, string>>({})
  const [addLoading, setAddLoading] = useState(false)

  // Edit modal
  const [editOpen, setEditOpen] = useState(false)
  const [editAdmin, setEditAdmin] = useState<Admin | null>(null)
  const [editName, setEditName] = useState('')
  const [editLoading, setEditLoading] = useState(false)

  // Disable confirm
  const [disableTarget, setDisableTarget] = useState<Admin | null>(null)
  const [disableLoading, setDisableLoading] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Revoke invite confirm
  const [revokeTarget, setRevokeTarget] = useState<AdminInvite | null>(null)
  const [revokeLoading, setRevokeLoading] = useState(false)

  // Stats — pre-populated from server
  const [activeCount, setActiveCount] = useState(hasServerData ? initialActiveCount : 0)
  const [disabledCount, setDisabledCount] = useState(hasServerData ? initialDisabledCount : 0)
  const [recentlyActive, setRecentlyActive] = useState<Admin[]>(hasServerData ? initialRecentlyActive : [])
  const [pendingInvites, setPendingInvites] = useState<AdminInvite[]>(hasServerData ? initialPendingInvites : [])

  const fetchAdmins = useCallback(async () => {
    setLoading(true)
    try {
      const q = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })
      if (search.trim()) q.set('search', search.trim())

      const res = await fetch(`/api/admins?${q.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to load admins')

      setAdmins((json.admins ?? []) as Admin[])
      setTotal((json.total ?? 0) as number)
      setActiveCount((json.activeCount ?? 0) as number)
      setDisabledCount((json.disabledCount ?? 0) as number)
      setRecentlyActive((json.recentlyActive ?? []) as Admin[])
      setPendingInvites((json.pendingInvites ?? []) as AdminInvite[])
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load admins', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, search, toast])

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false
      return
    }
    fetchAdmins()
  }, [fetchAdmins])
  useEffect(() => { setPage(1) }, [search])

  async function handleToggle(admin: Admin) {
    if (admin.is_active) {
      setDisableTarget(admin)
    } else {
      setTogglingId(admin.id)
      await setActive(admin, true)
      setTogglingId(null)
    }
  }

  async function setActive(admin: Admin, active: boolean) {
    if (!active) setDisableLoading(true)
    const res = await fetch(`/api/admins/${admin.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: active, targetName: admin.name }),
    })
    setDisableLoading(false)
    if (!res.ok) { toast('Failed to update admin', 'error'); return }
    toast(`Admin ${active ? 'enabled' : 'disabled'}`)
    setDisableTarget(null)
    fetchAdmins()
  }

  function openEdit(admin: Admin) {
    setEditAdmin(admin)
    setEditName(admin.name)
    setEditOpen(true)
  }

  function resetAddForm() {
    setAddName('')
    setAddEmail('')
    setAddRole('admin')
    setAddErrors({})
  }

  async function handleAdd() {
    const errs: Record<string, string> = {}
    if (!addName.trim()) errs.name = 'This field is required.'
    if (!addEmail.trim()) errs.email = 'This field is required.'
    else if (!/\S+@\S+\.\S+/.test(addEmail)) errs.email = 'Please enter a valid email address.'
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return }

    setAddLoading(true)
    try {
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: addName.trim(), email: addEmail.trim(), role: addRole }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to send invite')
      toast(`Invitation sent to ${addEmail.trim()}!`)
      setAddOpen(false)
      resetAddForm()
      fetchAdmins()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to send invite', 'error')
    } finally {
      setAddLoading(false)
    }
  }

  async function handleEdit() {
    if (!editAdmin) return
    setEditLoading(true)
    try {
      const res = await fetch(`/api/admins/${editAdmin.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim(), targetName: editAdmin.name }),
      })
      if (!res.ok) throw new Error('Failed to update admin')
      toast('Admin updated!')
      setEditOpen(false)
      fetchAdmins()
    } catch {
      toast('Failed to update admin', 'error')
    } finally {
      setEditLoading(false)
    }
  }

  async function handleRevokeInvite() {
    if (!revokeTarget) return
    setRevokeLoading(true)
    const res = await fetch(`/api/admins/invites/${revokeTarget.id}`, { method: 'DELETE' })
    setRevokeLoading(false)
    if (!res.ok) { toast('Failed to revoke invite', 'error'); return }
    toast('Invitation revoked')
    setRevokeTarget(null)
    fetchAdmins()
  }

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 14 }}>
        <div className="admins-controls">
          <div className="bb-search" style={{ flex: 1, padding: '9px 16px' }}>
            <Icon name="search" size={16} />
            <input placeholder="Search admins..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn primary" onClick={() => { resetAddForm(); setAddOpen(true) }}>
            <Icon name="plus" size={14} /> Invite Admin
          </button>
        </div>

        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th className="hide-mobile">Email</th>
                <th>Status</th>
                <th className="hide-mobile">Last Active</th>
                <th className="hide-mobile">Created On</th>
                <th style={{ width: 140, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            {loading ? <TableSkeleton rows={5} cols={6} /> : (
              <tbody>
                {admins.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-3)', padding: '40px 0' }}>No admins found.</td></tr>
                ) : admins.map(a => (
                  <tr key={a.id}>
                    <td>
                      <div className="row" style={{ gap: 12 }}>
                        <div style={{ position: 'relative' }}>
                          <div className={`avatar ${getAvatarColor(a.name)}`} style={{ width: 36, height: 36, fontSize: 12 }}>{getInitials(a.name)}</div>
                          {a.is_active && (
                            <span style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, borderRadius: '50%', background: 'var(--voxel)', border: '2px solid var(--surface)' }} />
                          )}
                        </div>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.2 }}>{a.name}</div>
                          {a.role === 'super_admin' && <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', color: 'var(--voxel)', marginTop: 3 }}>SUPER ADMIN</div>}
                        </div>
                      </div>
                    </td>
                    <td className="muted hide-mobile">{a.email}</td>
                    <td><Badge variant={a.is_active ? 'active' : 'disabled'}>{a.is_active ? 'Active' : 'Disabled'}</Badge></td>
                    <td className="muted hide-mobile">{a.last_active_at ? formatDistanceToNow(new Date(a.last_active_at), { addSuffix: true }) : 'Never'}</td>
                    <td className="muted hide-mobile">{new Date(a.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
                        <Toggle checked={a.is_active} onChange={() => handleToggle(a)} disabled={togglingId === a.id} />
                        <button className="btn ghost icon-only" style={{ width: 30, height: 30 }} onClick={() => openEdit(a)}><Icon name="edit" size={12} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      </div>

      {/* Right sidebar */}
      <div className="col bb-list-aside" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Admin Overview</h3></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ padding: 14, background: 'rgba(107,206,77,0.12)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--voxel)' }}>{activeCount}</div>
              <div className="muted" style={{ fontSize: 11 }}>Active</div>
            </div>
            <div style={{ padding: 14, background: 'var(--surface-soft)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-3)' }}>{disabledCount}</div>
              <div className="muted" style={{ fontSize: 11 }}>Disabled</div>
            </div>
          </div>
        </div>

        {pendingInvites.length > 0 && (
          <div className="bb-card">
            <div className="card-h">
              <h3>Pending Invites</h3>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: '2px 7px',
                background: 'rgba(236,87,81,0.12)', color: 'var(--coral)',
                borderRadius: 6,
              }}>{pendingInvites.length}</span>
            </div>
            <div className="col" style={{ gap: 10 }}>
              {pendingInvites.map(inv => (
                <div key={inv.id} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                  <div className={`avatar ${getAvatarColor(inv.full_name)}`} style={{ width: 32, height: 32, flexShrink: 0 }}>
                    {getInitials(inv.full_name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{inv.full_name}</div>
                    <div className="muted" style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.email}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>
                      Expires {formatDistanceToNow(new Date(inv.expires_at), { addSuffix: true })}
                    </div>
                  </div>
                  <button
                    className="btn ghost icon-only"
                    style={{ width: 28, height: 28, flexShrink: 0 }}
                    title="Revoke invite"
                    onClick={() => setRevokeTarget(inv)}
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bb-card">
          <div className="card-h"><h3>Recently Active</h3></div>
          <div className="col" style={{ gap: 12 }}>
            {recentlyActive.map(a => (
              <div key={a.id} className="row" style={{ gap: 10 }}>
                <div className={`avatar ${getAvatarColor(a.name)}`} style={{ width: 32, height: 32 }}>{getInitials(a.name)}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{a.name}</div>
                  <div className="muted" style={{ fontSize: 11 }}>{a.role === 'super_admin' ? 'Super Admin' : 'Admin'}</div>
                </div>
                <span className="muted" style={{ fontSize: 11 }}>{a.last_active_at ? formatDistanceToNow(new Date(a.last_active_at), { addSuffix: true }) : 'Never'}</span>
              </div>
            ))}
            {recentlyActive.length === 0 && (
              <div className="muted" style={{ fontSize: 13 }}>No recent activity.</div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .admins-controls { display: flex; gap: 10px; align-items: center; }
        @media (max-width: 720px) {
          .admins-controls { flex-wrap: wrap; }
          .admins-controls > .bb-search { flex: 1 1 100% !important; min-width: 0 !important; }
        }
      `}</style>

      {/* Invite Admin Modal */}
      <Modal
        open={addOpen}
        onClose={() => { setAddOpen(false); resetAddForm() }}
        title="Invite New Admin"
        footer={
          <>
            <button className="btn ghost" onClick={() => { setAddOpen(false); resetAddForm() }}>Cancel</button>
            <button className="btn primary" onClick={handleAdd} disabled={addLoading}>
              {addLoading ? 'Sending…' : 'Send Invitation'}
            </button>
          </>
        }>
        <div className="col" style={{ gap: 14 }}>
          <div className="field">
            <label>Full Name <span className="req">*</span></label>
            <input
              className={`input${addErrors.name ? ' invalid' : ''}`}
              placeholder="e.g. John Perera"
              value={addName}
              onChange={e => setAddName(e.target.value)}
            />
            {addErrors.name && <span className="err">{addErrors.name}</span>}
          </div>
          <div className="field">
            <label>Email Address <span className="req">*</span></label>
            <input
              className={`input${addErrors.email ? ' invalid' : ''}`}
              type="email"
              placeholder="john@example.com"
              value={addEmail}
              onChange={e => setAddEmail(e.target.value)}
            />
            {addErrors.email && <span className="err">{addErrors.email}</span>}
          </div>
          <div className="field">
            <label>Role</label>
            <div className="row" style={{ gap: 8 }}>
              {(['admin', 'super_admin'] as const).map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAddRole(r)}
                  style={{
                    flex: 1, padding: '10px 14px', borderRadius: 10, border: '1.5px solid',
                    borderColor: addRole === r ? 'var(--coral)' : 'var(--border)',
                    background: addRole === r ? 'rgba(236,87,81,0.08)' : 'transparent',
                    color: addRole === r ? 'var(--coral)' : 'var(--text-2)',
                    fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
                    transition: 'all 0.15s',
                  }}
                >
                  {r === 'super_admin' ? 'Super Admin' : 'Admin'}
                </button>
              ))}
            </div>
            <span className="helper">
              An invitation email will be sent. The link is valid for 24 hours.
            </span>
          </div>
        </div>
      </Modal>

      {/* Edit Admin Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit Admin — ${editAdmin?.name ?? ''}`}
        footer={
          <>
            <button className="btn ghost" onClick={() => setEditOpen(false)}>Cancel</button>
            <button className="btn primary" onClick={handleEdit} disabled={editLoading}>
              {editLoading ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        }>
        <div className="col" style={{ gap: 14 }}>
          <div className="field">
            <label>Full Name</label>
            <input className="input" value={editName} onChange={e => setEditName(e.target.value)} />
          </div>
          <div className="field">
            <label>Email Address</label>
            <input className="input" value={editAdmin?.email ?? ''} readOnly style={{ opacity: 0.6 }} />
          </div>
        </div>
      </Modal>

      {/* Disable Confirm */}
      <ConfirmModal
        open={!!disableTarget}
        onClose={() => setDisableTarget(null)}
        onConfirm={() => disableTarget && setActive(disableTarget, false)}
        title="Disable Admin"
        message={`Are you sure you want to disable ${disableTarget?.name}? They will not be able to log in.`}
        confirmLabel="Disable Admin"
        danger
        loading={disableLoading}
      />

      {/* Revoke Invite Confirm */}
      <ConfirmModal
        open={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirm={handleRevokeInvite}
        title="Revoke Invitation"
        message={`Revoke the pending invitation for ${revokeTarget?.full_name} (${revokeTarget?.email})? Their invite link will stop working.`}
        confirmLabel="Revoke Invite"
        danger
        loading={revokeLoading}
      />
    </div>
  )
}
