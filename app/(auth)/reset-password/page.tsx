'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { authClient } from '@/lib/auth/client'
import { Icon } from '@/components/ui/icons'

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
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

  const strength = pwdStrength(password)
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength]
  const strengthColor = ['', 'var(--coral)', 'var(--gold)', 'var(--sky)', 'var(--voxel)'][strength]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!password) errs.password = 'This field is required.'
    else if (password.length < 8) errs.password = 'Minimum 8 characters.'
    if (password !== confirm) errs.confirm = 'Passwords do not match.'
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    if (!token) {
      setErrors({ password: 'Invalid or expired reset link. Request a new one.' })
      return
    }

    setLoading(true)
    setErrors({})

    const { error } = await authClient.resetPassword({ newPassword: password, token })

    setLoading(false)
    if (error) {
      setErrors({ password: 'This link has expired or is invalid. Please request a new one.' })
      return
    }
    setDone(true)
    setTimeout(() => router.push('/login'), 3000)
  }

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
            This reset link is missing a token. Please request a new one.
          </p>
        </div>
        <Link href="/forgot-password" className="btn primary" style={{ textAlign: 'center', padding: '13px 18px' }}>
          Request New Link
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
          <h1>Password reset!</h1>
          <p className="mute" style={{ marginTop: 8 }}>
            Your password has been updated. Redirecting you to sign in…
          </p>
        </div>
        <Link href="/login" className="btn primary" style={{ textAlign: 'center', padding: '13px 18px' }}>
          Sign In Now
        </Link>
      </>
    )
  }

  return (
    <>
      <div className="login-form-head">
        <h1>Set new password</h1>
        <p className="mute">Choose a strong password for your account.</p>
      </div>

      <form onSubmit={handleSubmit} className="col" style={{ gap: 14 }}>
        <div className="field">
          <label>New Password <span className="req">*</span></label>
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
            <span className="tail" onClick={() => setShowPwd(!showPwd)} role="button">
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
            <span className="tail" onClick={() => setShowPwd(!showPwd)} role="button">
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
          {loading ? 'Saving…' : <><span>Set New Password</span> <Icon name="arrowR" size={16} /></>}
        </button>
      </form>

      <p className="login-footer">
        Remember your password?{' '}
        <Link href="/login" style={{ color: 'var(--coral)', fontWeight: 600 }}>
          Sign in
        </Link>
      </p>
    </>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="login-page">
      <div className="login-stage" style={{ gridTemplateColumns: '1fr' }}>
        <div className="login-form-wrap">
          <div className="login-form">
            <Suspense fallback={<div style={{ color: 'var(--text-3)', textAlign: 'center' }}>Loading…</div>}>
              <ResetPasswordForm />
            </Suspense>
          </div>
        </div>
      </div>

      <style>{`
        .login-page { min-height: 100vh; padding: 28px; display: grid; place-items: center; }
        .login-stage { width: 100%; max-width: 500px; background: var(--shell); border-radius: var(--r-xl); box-shadow: var(--shadow-shell); overflow: hidden; }
        .login-form-wrap { display: grid; place-items: center; padding: 48px 40px; }
        .login-form { width: 100%; max-width: 380px; display: flex; flex-direction: column; gap: 18px; }
        .login-form-head h1 { font-size: 28px; font-weight: 800; margin: 0 0 6px; letter-spacing: -0.02em; }
        .login-form-head p { margin: 0; font-size: 14px; }
        .login-footer { font-size: 12px; color: var(--text-3); text-align: center; margin: 0; }
      `}</style>
    </div>
  )
}
