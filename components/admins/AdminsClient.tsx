'use client'

import { useState, useEffect, useCallback } from 'react'
import { Icon } from '@/components/ui/icons'
import { Badge } from '@/components/ui/badge'
import { Toggle } from '@/components/ui/toggle'
import { Modal, ConfirmModal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor, formatRelativeTime } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'

interface Admin { id: string; name: string; email: string; role: string; is_active: boolean; last_active_at: string | null; createdAt: string }

const PAGE_SIZE = 20

export function AdminsClient({ currentAdmin }: { currentAdmin: { id: string; role: string; name: string } }) {
  const { toast } = useToast()
  const [admins, setAdmins] = useState<Admin[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  // Add modal
  const [addOpen, setAddOpen] = useState(false)
  const [addName, setAddName] = useState('')
  const [addEmail, setAddEmail] = useState('')
  const [addPwd, setAddPwd] = useState('')
  const [addPwd2, setAddPwd2] = useState('')
  const [addErrors, setAddErrors] = useState<Record<string, string>>({})
  const [addLoading, setAddLoading] = useState(false)
  const [showAddPwd, setShowAddPwd] = useState(false)
  const [showAddPwd2, setShowAddPwd2] = useState(false)

  // Edit modal
  const [editOpen, setEditOpen] = useState(false)
  const [editAdmin, setEditAdmin] = useState<Admin | null>(null)
  const [editName, setEditName] = useState('')
  const [editResetPwd, setEditResetPwd] = useState(false)
  const [editPwd, setEditPwd] = useState('')
  const [editPwd2, setEditPwd2] = useState('')
  const [editLoading, setEditLoading] = useState(false)
  const [showEditPwd, setShowEditPwd] = useState(false)

  // Disable confirm
  const [disableTarget, setDisableTarget] = useState<Admin | null>(null)
  const [disableLoading, setDisableLoading] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Stats
  const [activeCount, setActiveCount] = useState(0)
  const [disabledCount, setDisabledCount] = useState(0)
  const [recentlyActive, setRecentlyActive] = useState<Admin[]>([])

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
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load admins', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, search, toast])

  useEffect(() => { fetchAdmins() }, [fetchAdmins])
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
    setEditResetPwd(false)
    setEditPwd('')
    setEditPwd2('')
    setEditOpen(true)
  }

  async function handleAdd() {
    const errs: Record<string, string> = {}
    if (!addName.trim()) errs.name = 'This field is required.'
    if (!addEmail.trim()) errs.email = 'This field is required.'
    else if (!/\S+@\S+\.\S+/.test(addEmail)) errs.email = 'Please enter a valid email address.'
    if (!addPwd) errs.pwd = 'This field is required.'
    else if (addPwd.length < 8) errs.pwd = 'Minimum 8 characters.'
    if (addPwd !== addPwd2) errs.pwd2 = 'Passwords do not match.'
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return }

    setAddLoading(true)
    try {
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: addName.trim(), email: addEmail.trim(), password: addPwd }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed to create admin')
      toast(`Admin account created for ${addName.trim()}!`)
      setAddOpen(false)
      setAddName(''); setAddEmail(''); setAddPwd(''); setAddPwd2('')
      fetchAdmins()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed', 'error')
    } finally {
      setAddLoading(false)
    }
  }

  async function handleEdit() {
    if (!editAdmin) return
    if (editResetPwd) {
      if (editPwd.length < 8) { toast('Password must be at least 8 characters', 'error'); return }
      if (editPwd !== editPwd2) { toast('Passwords do not match', 'error'); return }
    }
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

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 14 }}>
        <div className="admins-controls">
          <div className="bb-search" style={{ flex: 1, padding: '9px 16px' }}>
            <Icon name="search" size={16} />
            <input placeholder="Search admins..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn primary" onClick={() => setAddOpen(true)}>
            <Icon name="plus" size={14} /> Add Admin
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

      {/* Add Admin Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add New Admin"
        footer={
          <>
            <button className="btn ghost" onClick={() => setAddOpen(false)}>Cancel</button>
            <button className="btn primary" onClick={handleAdd} disabled={addLoading}>{addLoading ? 'Creating…' : 'Create Admin'}</button>
          </>
        }>
        <div className="col" style={{ gap: 14 }}>
          <div className="field">
            <label>Full Name <span className="req">*</span></label>
            <input className={`input${addErrors.name ? ' invalid' : ''}`} placeholder="e.g. John Perera" value={addName} onChange={e => setAddName(e.target.value)} />
            {addErrors.name && <span className="err">{addErrors.name}</span>}
          </div>
          <div className="field">
            <label>Email Address <span className="req">*</span></label>
            <input className={`input${addErrors.email ? ' invalid' : ''}`} type="email" placeholder="john@example.com" value={addEmail} onChange={e => setAddEmail(e.target.value)} />
            {addErrors.email && <span className="err">{addErrors.email}</span>}
          </div>
          <div className="field">
            <label>Password <span className="req">*</span></label>
            <div className="input-with-icon">
              <Icon name="lock" size={16} />
              <input className={`input${addErrors.pwd ? ' invalid' : ''}`} type={showAddPwd ? 'text' : 'password'} value={addPwd} onChange={e => setAddPwd(e.target.value)} />
              <span className="tail" onClick={() => setShowAddPwd(!showAddPwd)} role="button"><Icon name={showAddPwd ? 'eyeOff' : 'eye'} size={16} /></span>
            </div>
            {addErrors.pwd ? <span className="err">{addErrors.pwd}</span> : <span className="helper">The admin can change this after logging in.</span>}
          </div>
          <div className="field">
            <label>Confirm Password <span className="req">*</span></label>
            <div className="input-with-icon">
              <Icon name="lock" size={16} />
              <input className={`input${addErrors.pwd2 ? ' invalid' : ''}`} type={showAddPwd2 ? 'text' : 'password'} value={addPwd2} onChange={e => setAddPwd2(e.target.value)} />
              <span className="tail" onClick={() => setShowAddPwd2(!showAddPwd2)} role="button"><Icon name={showAddPwd2 ? 'eyeOff' : 'eye'} size={16} /></span>
            </div>
            {addErrors.pwd2 && <span className="err">{addErrors.pwd2}</span>}
          </div>
        </div>
      </Modal>

      {/* Edit Admin Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title={`Edit Admin — ${editAdmin?.name ?? ''}`}
        footer={
          <>
            <button className="btn ghost" onClick={() => setEditOpen(false)}>Cancel</button>
            <button className="btn primary" onClick={handleEdit} disabled={editLoading}>{editLoading ? 'Saving…' : 'Save Changes'}</button>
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
          <div className="row" style={{ gap: 10 }}>
            <input type="checkbox" id="resetpwd" checked={editResetPwd} onChange={e => setEditResetPwd(e.target.checked)} />
            <label htmlFor="resetpwd" style={{ cursor: 'pointer', fontSize: 14 }}>Reset Password</label>
          </div>
          {editResetPwd && (
            <>
              <div className="field">
                <label>New Password</label>
                <div className="input-with-icon">
                  <Icon name="lock" size={16} />
                  <input className="input" type={showEditPwd ? 'text' : 'password'} value={editPwd} onChange={e => setEditPwd(e.target.value)} />
                  <span className="tail" onClick={() => setShowEditPwd(!showEditPwd)} role="button"><Icon name={showEditPwd ? 'eyeOff' : 'eye'} size={16} /></span>
                </div>
              </div>
              <div className="field">
                <label>Confirm Password</label>
                <div className="input-with-icon">
                  <Icon name="lock" size={16} />
                  <input className="input" type={showEditPwd ? 'text' : 'password'} value={editPwd2} onChange={e => setEditPwd2(e.target.value)} />
                  <span className="tail" onClick={() => setShowEditPwd(!showEditPwd)} role="button"><Icon name={showEditPwd ? 'eyeOff' : 'eye'} size={16} /></span>
                </div>
              </div>
            </>
          )}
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
    </div>
  )
}
