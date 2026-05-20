'use client'

import { useState } from 'react'
import Link from 'next/link'
import { authClient } from '@/lib/auth/client'
import { Icon } from '@/components/ui/icons'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) { setError('Please enter your email address.'); return }
    setLoading(true)
    setError('')

    const { error: err } = await authClient.requestPasswordReset({
      email,
      redirectTo: '/reset-password',
    })

    setLoading(false)
    if (err) {
      setError('Something went wrong. Please try again.')
      return
    }
    setSent(true)
  }

  return (
    <div className="login-page">
      <div className="login-stage" style={{ gridTemplateColumns: '1fr' }}>
        <div className="login-form-wrap">
          <div className="login-form">
            {sent ? (
              <>
                <div style={{
                  width: 56, height: 56, borderRadius: '50%',
                  background: 'rgba(107,206,77,0.15)', display: 'grid', placeItems: 'center',
                  margin: '0 auto 18px',
                }}>
                  <Icon name="check" size={26} style={{ color: 'var(--voxel)' }} />
                </div>
                <div className="login-form-head" style={{ textAlign: 'center' }}>
                  <h1>Check your inbox</h1>
                  <p className="mute" style={{ marginTop: 8, lineHeight: 1.6 }}>
                    If <b>{email}</b> is registered, you&apos;ll receive a reset link shortly.
                    Check your spam folder if it doesn&apos;t arrive within a few minutes.
                  </p>
                </div>
                <Link href="/login" className="btn primary" style={{ textAlign: 'center', padding: '13px 18px' }}>
                  Back to Sign In
                </Link>
              </>
            ) : (
              <>
                <div className="login-form-head">
                  <h1>Forgot password?</h1>
                  <p className="mute">Enter your email and we&apos;ll send a reset link.</p>
                </div>

                {error && (
                  <div className="login-err">
                    <Icon name="warning" size={16} /> {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="col" style={{ gap: 14 }}>
                  <div className="field">
                    <label>Email address</label>
                    <div className="input-with-icon">
                      <Icon name="search" size={16} />
                      <input
                        className="input"
                        type="email"
                        placeholder="you@blockboard.lk"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        autoComplete="email"
                        autoFocus
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn primary"
                    style={{ padding: '13px 18px', marginTop: 6 }}
                    disabled={loading}
                  >
                    {loading ? 'Sending…' : <><span>Send Reset Link</span> <Icon name="arrowR" size={16} /></>}
                  </button>
                </form>

                <p className="login-footer">
                  Remember your password?{' '}
                  <Link href="/login" style={{ color: 'var(--coral)', fontWeight: 600 }}>
                    Sign in
                  </Link>
                </p>
              </>
            )}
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
        .login-err { background: rgba(236,87,81,0.14); border: 1px solid rgba(236,87,81,0.3); color: var(--coral); padding: 10px 12px; border-radius: 10px; font-size: 13px; display: flex; align-items: center; gap: 8px; }
        .login-footer { font-size: 12px; color: var(--text-3); text-align: center; margin: 0; }
      `}</style>
    </div>
  )
}
