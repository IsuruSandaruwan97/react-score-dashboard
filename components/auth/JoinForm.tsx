'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/icons'

interface InviteInfo {
  email: string
  full_name: string
  role: string
}

interface Props {
  token: string | null
  invite: InviteInfo | null
  siteName: string
}

function pwdStrength(pwd: string): number {
  if (!pwd) return 0
  let s = 0
  if (pwd.length >= 8) s++
  if (/[A-Z]/.test(pwd)) s++
  if (/[0-9]/.test(pwd)) s++
  if (/[^A-Za-z0-9]/.test(pwd)) s++
  return s
}

export function JoinForm({ token, invite, siteName }: Props) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const strength = pwdStrength(password)
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength]
  const strengthColor = ['', 'var(--coral)', 'var(--gold)', 'var(--sky)', 'var(--voxel)'][strength]

  // No token in URL
  if (!token) {
    return (
      <>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'rgba(236,87,81,0.15)', display: 'grid', placeItems: 'center',
          margin: '0 auto 18px',
        }}>
          <Icon name="warning" size={26} style={{ color: 'var(--coral)' }} />
        </div>
        <div className="login-form-head" style={{ textAlign: 'center' }}>
          <h1>Invalid link</h1>
          <p className="mute" style={{ marginTop: 8 }}>
            This invitation link is missing or malformed. Please contact your administrator.
          </p>
        </div>
        <Link href="/login" className="btn primary" style={{ textAlign: 'center', padding: '13px 18px' }}>
          Go to Sign In
        </Link>
      </>
    )
  }

  // Token present but no matching invite (expired or already used)
  if (!invite) {
    return (
      <>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'rgba(236,87,81,0.15)', display: 'grid', placeItems: 'center',
          margin: '0 auto 18px',
        }}>
          <Icon name="warning" size={26} style={{ color: 'var(--coral)' }} />
        </div>
        <div className="login-form-head" style={{ textAlign: 'center' }}>
          <h1>Link expired</h1>
          <p className="mute" style={{ marginTop: 8 }}>
            This invitation link has expired or has already been used. Please ask your administrator to send a new invitation.
          </p>
        </div>
        <Link href="/login" className="btn primary" style={{ textAlign: 'center', padding: '13px 18px' }}>
          Go to Sign In
        </Link>
      </>
    )
  }

  if (done) {
    return (
      <>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'rgba(107,206,77,0.15)', display: 'grid', placeItems: 'center',
          margin: '0 auto 18px',
        }}>
          <Icon name="check" size={26} style={{ color: 'var(--voxel)' }} />
        </div>
        <div className="login-form-head" style={{ textAlign: 'center' }}>
          <h1>Account created!</h1>
          <p className="mute" style={{ marginTop: 8 }}>
            Your {siteName} account is ready. Sign in below to get started.
          </p>
        </div>
        <Link href="/login" className="btn primary" style={{ textAlign: 'center', padding: '13px 18px' }}>
          Sign In
        </Link>
      </>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!password) errs.password = 'This field is required.'
    else if (password.length < 8) errs.password = 'Minimum 8 characters.'
    if (password !== confirm) errs.confirm = 'Passwords do not match.'
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setLoading(true)
    setErrors({})

    try {
      const res = await fetch('/api/invites/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const json = await res.json() as { error?: string; ok?: boolean }

      if (!res.ok) {
        setErrors({ password: json.error ?? 'Something went wrong. Please try again.' })
        return
      }

      setDone(true)
    } catch {
      setErrors({ password: 'Something went wrong. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="login-form-head">
        <h1>Set your password</h1>
        <p className="mute">
          Welcome, <strong>{invite.full_name}</strong>! Choose a password to activate your{' '}
          {invite.role === 'super_admin' ? 'Super Admin' : 'Admin'} account on {siteName}.
        </p>
      </div>

      {/* Read-only email */}
      <div className="field">
        <label>Email address</label>
        <input className="input" type="email" value={invite.email} readOnly style={{ opacity: 0.6 }} />
      </div>

      <form onSubmit={handleSubmit} className="col" style={{ gap: 14 }}>
        <div className="field">
          <label>Password <span className="req">*</span></label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.password ? ' invalid' : ''}`}
              type={showPwd ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="new-password"
              autoFocus
            />
            <span className="tail" onClick={() => setShowPwd(v => !v)} role="button">
              <Icon name={showPwd ? 'eyeOff' : 'eye'} size={16} />
            </span>
          </div>
          {password && (
            <div style={{ marginTop: 6 }}>
              <div className="progress">
                <div style={{ width: `${strength * 25}%`, background: strengthColor }} />
              </div>
              <span style={{ fontSize: 11, color: strengthColor, marginTop: 3, display: 'block' }}>
                {strengthLabel}
              </span>
            </div>
          )}
          {errors.password && <span className="err">{errors.password}</span>}
        </div>

        <div className="field">
          <label>Confirm Password <span className="req">*</span></label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.confirm ? ' invalid' : ''}`}
              type={showPwd ? 'text' : 'password'}
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              autoComplete="new-password"
            />
            <span className="tail" onClick={() => setShowPwd(v => !v)} role="button">
              <Icon name={showPwd ? 'eyeOff' : 'eye'} size={16} />
            </span>
          </div>
          {errors.confirm && <span className="err">{errors.confirm}</span>}
        </div>

        <button
          type="submit"
          className="btn primary"
          style={{ padding: '13px 18px', marginTop: 6 }}
          disabled={loading}
        >
          {loading
            ? 'Creating account…'
            : <><span>Activate Account</span> <Icon name="arrowR" size={16} /></>
          }
        </button>
      </form>

      <p className="login-footer">
        Already have an account?{' '}
        <Link href="/login" style={{ color: 'var(--coral)', fontWeight: 600 }}>
          Sign in
        </Link>
      </p>
    </>
  )
}
