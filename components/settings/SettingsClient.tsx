'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth/client'
import { Icon } from '@/components/ui/icons'
import { useToast } from '@/components/ui/toast'
import { THEMES, PRESET_COLORS, applyTheme } from '@/lib/theme'
import type { Admin, Settings } from '@/types'

interface Props { admin: Admin; settings: Settings | null }

type Section = 'appearance' | 'scoreboard' | 'account' | 'security'

export function SettingsClient({ admin, settings }: Props) {
  const { toast } = useToast()
  const isSuperAdmin = admin.role === 'super_admin'
  const [section, setSection] = useState<Section>(isSuperAdmin ? 'appearance' : 'scoreboard')

  const SECTIONS = [
    ...(isSuperAdmin ? [{ id: 'appearance' as Section, label: 'Appearance', icon: 'sparkle', desc: 'Theme & colors' }] : []),
    { id: 'scoreboard' as Section, label: 'Scoreboard', icon: 'scores', desc: 'Live panel options' },
    { id: 'account' as Section, label: 'Account', icon: 'admins', desc: 'Personal info' },
    { id: 'security' as Section, label: 'Security', icon: 'lock', desc: 'Password & sessions' },
  ]

  return (
    <div className="bb-grid-aside-l">
      {/* Section nav */}
      <div className="bb-card tight" style={{ padding: 10, height: 'fit-content' }}>
        <div className="col" style={{ gap: 4 }}>
          {SECTIONS.map(s => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '11px 12px', borderRadius: 11,
                color: section === s.id ? 'white' : 'var(--text-2)',
                background: section === s.id ? 'var(--coral)' : 'transparent',
                transition: 'all 0.15s', textAlign: 'left', cursor: 'pointer',
                border: 'none', fontFamily: 'inherit', width: '100%',
              }}
            >
              <Icon name={s.icon} size={16} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: section === s.id ? 'rgba(255,255,255,0.8)' : 'var(--text-3)' }}>{s.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="bb-card">
        {section === 'appearance' && isSuperAdmin && (
          <AppearanceSection admin={admin} settings={settings} />
        )}
        {section === 'scoreboard' && (
          <ScoreboardSection admin={admin} settings={settings} />
        )}
        {section === 'account' && (
          <AccountSection admin={admin} />
        )}
        {section === 'security' && (
          <SecuritySection admin={admin} />
        )}
      </div>
    </div>
  )
}

function AppearanceSection({ admin, settings }: { admin: Admin; settings: Settings | null }) {
  const { toast } = useToast()
  const [bgColor, setBgColor] = useState(settings?.background_color ?? PRESET_COLORS[0])
  const [saving, setSaving] = useState(false)

  function pickColor(c: string) {
    setBgColor(c)
    applyTheme(c)
  }

  async function save() {
    setSaving(true)
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settingsId: settings?.id,
        background_color: bgColor,
        details: `Updated background color to ${bgColor}`,
      }),
    })
    if (!res.ok) {
      setSaving(false)
      toast('Failed to save appearance', 'error')
      return
    }
    setSaving(false)
    toast('Appearance saved!')
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Appearance</h3>
        <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>Customize the look of your BLOCKBOARD instance.</p>
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label>Background Color</label>
        <div className="row" style={{ gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          {PRESET_COLORS.map(c => (
            <span
              key={c}
              className={`swatch${bgColor === c ? ' active' : ''}`}
              style={{ background: c }}
              onClick={() => pickColor(c)}
            />
          ))}
        </div>
        <div className="row" style={{ gap: 10 }}>
          <span className="swatch" style={{ background: bgColor, cursor: 'default', border: '2px solid var(--border-strong)' }} />
          <input
            className="input mono"
            value={bgColor}
            onChange={e => { setBgColor(e.target.value); applyTheme(e.target.value) }}
            style={{ maxWidth: 160 }}
          />
        </div>
      </div>

      <div className="field">
        <label>Live Preview</label>
        <div style={{ borderRadius: 18, overflow: 'hidden', border: '1px solid var(--border)' }}>
          <div style={{
            background: bgColor, padding: 30, minHeight: 180,
            display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', position: 'relative',
          }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
            <div style={{ position: 'relative' }}>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>Preview</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'white' }}>This is how your dashboard background will look.</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <span style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 12, color: 'white' }}>Sample card</span>
                <span style={{ padding: '6px 12px', background: 'var(--coral)', borderRadius: 8, fontSize: 12, color: 'white' }}>Active state</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <button className="btn primary" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save Appearance'}
        </button>
      </div>
    </div>
  )
}

function ScoreboardSection({ admin, settings }: { admin: Admin; settings: Settings | null }) {
  const { toast } = useToast()
  const [topN, setTopN] = useState(settings?.scoreboard_count ?? 5)
  const [title, setTitle] = useState(settings?.scoreboard_title ?? 'Top Players')
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settingsId: settings?.id,
        scoreboard_count: topN,
        scoreboard_title: title,
        details: `Updated scoreboard settings: count=${topN}, title="${title}"`,
      }),
    })
    setSaving(false)
    toast('Scoreboard settings saved!')
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Scoreboard</h3>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-3)' }}>Configure the live scoreboard panel.</p>
      </div>

      <div className="field" style={{ maxWidth: 280 }}>
        <label>Top Players Count</label>
        <input
          className="input"
          type="number"
          min={1}
          max={50}
          value={topN}
          onChange={e => setTopN(parseInt(e.target.value) || 5)}
        />
        <span className="helper">How many top players to show in the scoreboard panel.</span>
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label>Scoreboard Title</label>
        <input
          className="input"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="e.g. Top Players"
        />
      </div>

      <div>
        <button className="btn primary" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save Scoreboard Settings'}
        </button>
      </div>
    </div>
  )
}

function AccountSection({ admin }: { admin: Admin }) {
  const { toast } = useToast()
  const [fullName, setFullName] = useState(admin.name)
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: fullName.trim() }),
    })
    setSaving(false)
    toast('Account updated!')
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Account</h3>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-3)' }}>Update your personal information.</p>
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label>Full Name</label>
        <input
          className="input"
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          placeholder="Your full name"
        />
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label>Email Address</label>
        <input className="input" value={admin.email} readOnly style={{ opacity: 0.6 }} />
        <span className="helper">Email cannot be changed here. Contact your Super Admin.</span>
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label>Role</label>
        <input className="input" value={admin.role === 'super_admin' ? 'Super Admin' : 'Admin'} readOnly style={{ opacity: 0.6 }} />
      </div>

      <div>
        <button className="btn primary" onClick={save} disabled={saving || !fullName.trim()}>
          {saving ? 'Saving…' : 'Save Account'}
        </button>
      </div>
    </div>
  )
}

function SecuritySection({ admin }: { admin: Admin }) {
  const { toast } = useToast()
  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [showCurrentPwd, setShowCurrentPwd] = useState(false)
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [showConfirmPwd, setShowConfirmPwd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function pwdStrength(pwd: string) {
    if (!pwd) return 0
    let s = 0
    if (pwd.length >= 8) s++
    if (/[A-Z]/.test(pwd)) s++
    if (/[0-9]/.test(pwd)) s++
    if (/[^A-Za-z0-9]/.test(pwd)) s++
    return s
  }

  const strength = pwdStrength(newPwd)
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength]
  const strengthColor = ['', 'var(--coral)', 'var(--gold)', 'var(--sky)', 'var(--voxel)'][strength]

  async function handleChangePwd() {
    const errs: Record<string, string> = {}
    if (!currentPwd) errs.current = 'This field is required.'
    if (!newPwd) errs.new = 'This field is required.'
    else if (newPwd.length < 8) errs.new = 'Minimum 8 characters.'
    if (newPwd !== confirmPwd) errs.confirm = 'Passwords do not match.'
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setSaving(true)
    const res = await authClient.changePassword({ currentPassword: currentPwd, newPassword: newPwd })
    if (res.error) {
      setErrors({ current: 'Current password is incorrect.' })
      setSaving(false)
      return
    }

    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'UPDATE', targetType: 'admin', targetId: admin.id, details: `Changed password for ${admin.email}` }),
    })

    setSaving(false)
    setCurrentPwd(''); setNewPwd(''); setConfirmPwd('')
    setErrors({})
    toast('Password changed!')
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Security</h3>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-3)' }}>Manage your password.</p>
      </div>

      <div className="col" style={{ gap: 14, maxWidth: 400 }}>
        <div className="field">
          <label>Current Password <span className="req">*</span></label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.current ? ' invalid' : ''}`}
              type={showCurrentPwd ? 'text' : 'password'}
              value={currentPwd}
              onChange={e => setCurrentPwd(e.target.value)}
            />
            <span className="tail" onClick={() => setShowCurrentPwd(!showCurrentPwd)} role="button">
              <Icon name={showCurrentPwd ? 'eyeOff' : 'eye'} size={16} />
            </span>
          </div>
          {errors.current && <span className="err">{errors.current}</span>}
        </div>

        <div className="field">
          <label>New Password <span className="req">*</span></label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.new ? ' invalid' : ''}`}
              type={showNewPwd ? 'text' : 'password'}
              value={newPwd}
              onChange={e => setNewPwd(e.target.value)}
            />
            <span className="tail" onClick={() => setShowNewPwd(!showNewPwd)} role="button">
              <Icon name={showNewPwd ? 'eyeOff' : 'eye'} size={16} />
            </span>
          </div>
          {newPwd && (
            <div>
              <div className="progress" style={{ marginTop: 6 }}>
                <div style={{ width: `${strength * 25}%`, background: strengthColor }} />
              </div>
              <span style={{ fontSize: 11, color: strengthColor, marginTop: 3, display: 'block' }}>{strengthLabel}</span>
            </div>
          )}
          {errors.new && <span className="err">{errors.new}</span>}
        </div>

        <div className="field">
          <label>Confirm New Password <span className="req">*</span></label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.confirm ? ' invalid' : ''}`}
              type={showConfirmPwd ? 'text' : 'password'}
              value={confirmPwd}
              onChange={e => setConfirmPwd(e.target.value)}
            />
            <span className="tail" onClick={() => setShowConfirmPwd(!showConfirmPwd)} role="button">
              <Icon name={showConfirmPwd ? 'eyeOff' : 'eye'} size={16} />
            </span>
          </div>
          {errors.confirm && <span className="err">{errors.confirm}</span>}
        </div>

        <button className="btn primary" onClick={handleChangePwd} disabled={saving}>
          {saving ? 'Changing…' : 'Change Password'}
        </button>
      </div>
    </div>
  )
}
