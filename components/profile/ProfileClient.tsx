'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Icon } from '@/components/ui/icons'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import { getInitials, getAvatarColor } from '@/lib/utils'
import { format, formatDistanceToNow } from 'date-fns'
import type { Admin, AuditLog } from '@/types'

interface Props { admin: Admin; loginHistory: AuditLog[] }

export function ProfileClient({ admin: initialAdmin, loginHistory }: Props) {
  const { toast } = useToast()
  const [admin, setAdmin] = useState(initialAdmin)
  const [editing, setEditing] = useState(false)
  const [fullName, setFullName] = useState(admin.name)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  async function handleSave() {
    if (!fullName.trim()) return
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('user')
      .update({ name: fullName.trim() })
      .eq('id', admin.id)
    if (error) { toast('Failed to update profile', 'error'); setSaving(false); return }
    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'UPDATE', targetType: 'admin', targetId: admin.id, details: `Updated profile: ${admin.email}` }),
    })
    setAdmin(prev => ({ ...prev, name: fullName.trim() }))
    setEditing(false)
    setSaving(false)
    toast('Profile updated!')
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { toast('File too large (max 2MB)', 'error'); return }

    setUploading(true)
    const supabase = createClient()
    const ext = file.name.split('.').pop()
    const path = `avatars/${admin.id}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true })

    if (uploadErr) { toast('Failed to upload avatar', 'error'); setUploading(false); return }

    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar_url: publicUrl }),
    })
    setAdmin(prev => ({ ...prev, avatar_url: publicUrl }))
    setUploading(false)
    toast('Avatar updated!')
  }

  const avatarColor = getAvatarColor(admin.name)
  const initials = getInitials(admin.name)

  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <div className="col" style={{ gap: 18 }}>
        {/* Profile card */}
        <div className="bb-card">
          <div className="row" style={{ gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            {/* Avatar */}
            <div style={{ position: 'relative' }}>
              {admin.avatar_url ? (
                <img
                  src={admin.avatar_url}
                  alt={admin.name}
                  style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border-strong)' }}
                />
              ) : (
                <div className={`avatar xl ${avatarColor}`}>{initials}</div>
              )}
              <label
                htmlFor="avatar-upload"
                style={{
                  position: 'absolute', bottom: 0, right: 0,
                  width: 30, height: 30, borderRadius: '50%',
                  background: 'var(--coral)', display: 'grid', placeItems: 'center',
                  cursor: 'pointer', border: '2px solid var(--shell)',
                }}
                title="Change photo"
              >
                {uploading ? <Icon name="refresh" size={14} style={{ color: 'white' }} /> : <Icon name="camera" size={14} style={{ color: 'white' }} />}
              </label>
              <input id="avatar-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {editing ? (
                <div className="col" style={{ gap: 10 }}>
                  <div className="field">
                    <label>Full Name</label>
                    <input
                      className="input"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <button className="btn primary sm" onClick={handleSave} disabled={saving}>
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button className="btn ghost sm" onClick={() => { setEditing(false); setFullName(admin.name) }}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="row" style={{ gap: 10, alignItems: 'center', marginBottom: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{admin.name}</h2>
                    <button className="btn ghost sm" onClick={() => setEditing(true)}>
                      <Icon name="edit" size={12} /> Edit
                    </button>
                  </div>
                  <div style={{ fontSize: 14, color: 'var(--text-3)', marginBottom: 8 }}>{admin.email}</div>
                  <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                    <Badge variant={admin.role === 'super_admin' ? 'active' : 'sky'}>
                      {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                    </Badge>
                    <Badge variant={admin.is_active ? 'active' : 'disabled'}>
                      {admin.is_active ? 'Active' : 'Disabled'}
                    </Badge>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Details card */}
        <div className="bb-card">
          <div className="card-h"><h3>Account Details</h3></div>
          <div className="col" style={{ gap: 12 }}>
            {[
              { label: 'Email', value: admin.email },
              { label: 'Role', value: admin.role === 'super_admin' ? 'Super Admin' : 'Admin' },
              { label: 'Status', value: admin.is_active ? 'Active' : 'Disabled' },
              { label: 'Member Since', value: format(new Date(admin.createdAt), 'MMMM d, yyyy') },
              { label: 'Last Active', value: admin.last_active_at ? formatDistanceToNow(new Date(admin.last_active_at), { addSuffix: true }) : 'Never' },
            ].map(row => (
              <div key={row.label} className="row" style={{ justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                <span style={{ color: 'var(--text-3)' }}>{row.label}</span>
                <b>{row.value}</b>
              </div>
            ))}
          </div>
        </div>

        {/* Login history */}
        <div className="bb-card flush">
          <div className="card-h" style={{ padding: '20px 22px 0' }}>
            <h3>Login History</h3>
          </div>
          <div style={{ padding: '0 0 4px' }}>
            {loginHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-3)', fontSize: 13 }}>No login history.</div>
            ) : (
              <table className="bb-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Status</th>
                    <th>Details</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {loginHistory.map(log => {
                    const isSuccess = !log.details.toLowerCase().includes('failed')
                    return (
                      <tr key={log.id}>
                        <td className="mono" style={{ fontSize: 12 }}>{format(new Date(log.created_at), 'MMM d, yyyy HH:mm')}</td>
                        <td>
                          <Badge variant={isSuccess ? 'active' : undefined} style={!isSuccess ? { background: 'rgba(236,87,81,0.14)', color: 'var(--coral)' } : undefined}>
                            {isSuccess ? 'Success' : 'Failed'}
                          </Badge>
                        </td>
                        <td style={{ fontSize: 13, color: 'var(--text-3)' }}>{log.details}</td>
                        <td className="mono muted">{log.ip_address ?? '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><h3>Quick Stats</h3></div>
          <div className="col" style={{ gap: 10 }}>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
              <span className="muted">Total Logins</span>
              <b>{loginHistory.filter(l => !l.details.toLowerCase().includes('failed')).length}</b>
            </div>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
              <span className="muted">Failed Attempts</span>
              <b style={{ color: 'var(--coral)' }}>{loginHistory.filter(l => l.details.toLowerCase().includes('failed')).length}</b>
            </div>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
              <span className="muted">Last Login</span>
              <b style={{ fontSize: 12 }}>
                {loginHistory.length > 0
                  ? formatDistanceToNow(new Date(loginHistory[0].created_at), { addSuffix: true })
                  : 'Never'}
              </b>
            </div>
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h"><h3>Permissions</h3></div>
          <div className="col" style={{ gap: 8, fontSize: 13 }}>
            {admin.role === 'super_admin' ? (
              <>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>Create & edit events</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>Manage admins</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>Enable/disable events</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>Export all data</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>View audit logs</span></div>
              </>
            ) : (
              <>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>View events</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>Enter scores</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="check" size={14} style={{ color: 'var(--voxel)', flexShrink: 0 }} /><span>Manage players</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="x" size={14} style={{ color: 'var(--text-mute)', flexShrink: 0 }} /><span style={{ color: 'var(--text-mute)' }}>Create/edit events</span></div>
                <div className="row" style={{ gap: 8 }}><Icon name="x" size={14} style={{ color: 'var(--text-mute)', flexShrink: 0 }} /><span style={{ color: 'var(--text-mute)' }}>Admin management</span></div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
