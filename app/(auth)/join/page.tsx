import { Suspense } from 'react'
import { createServiceClient } from '@/lib/supabase/server'
import { JoinForm } from '@/components/auth/JoinForm'

interface Props {
  searchParams: Promise<{ token?: string }>
}

export default async function JoinPage({ searchParams }: Props) {
  const { token } = await searchParams

  const supabase = createServiceClient()

  const [siteConfigResult, inviteResult] = await Promise.all([
    supabase.from('site_config').select('site_name, logo_char, logo_url').limit(1).single(),
    token
      ? supabase
          .from('admin_invites')
          .select('id, email, full_name, role, expires_at')
          .eq('token', token)
          .is('accepted_at', null)
          .gt('expires_at', new Date().toISOString())
          .single()
      : Promise.resolve({ data: null, error: null }),
  ])

  const siteConfig = siteConfigResult.data
  const invite = inviteResult.data

  const siteName = siteConfig?.site_name ?? 'BLOCKBOARD'
  const logoChar = siteConfig?.logo_char ?? 'B'
  const logoUrl = siteConfig?.logo_url ?? null

  return (
    <div className="login-page">
      <div className="login-stage" style={{ gridTemplateColumns: '1fr' }}>
        <div className="login-form-wrap">
          <div className="login-form">
            {/* Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: logoUrl ? 'var(--surface-2)' : 'var(--coral)',
                border: logoUrl ? '1px solid var(--border)' : 'none',
                display: 'grid', placeItems: 'center', overflow: 'hidden', flexShrink: 0,
              }}>
                {logoUrl
                  ? <img src={logoUrl} alt="" style={{ width: 28, height: 28, objectFit: 'contain' }} />
                  : <span style={{ color: 'white', fontWeight: 800, fontSize: 16 }}>{logoChar}</span>
                }
              </div>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{siteName}</span>
            </div>

            <Suspense fallback={<div style={{ color: 'var(--text-3)', textAlign: 'center' }}>Loading…</div>}>
              <JoinForm
                token={token ?? null}
                invite={invite ? {
                  email: invite.email,
                  full_name: invite.full_name,
                  role: invite.role,
                } : null}
                siteName={siteName}
              />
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
