'use client'

import { useMemo, useState, useEffect } from 'react'
import { useGlobalPresenceSnapshot } from '@/hooks/useGlobalPresence'
import { getAvatarColor, getInitials } from '@/lib/utils'
import type { PresenceState } from '@/types'

interface Props {
  fallbackCount?: number
}

function uniqueAdmins(presences: PresenceState[]) {
  return Array.from(new Map(presences.map(p => [p.admin_id, p])).values())
}

export function OnlineAdminsStat({ fallbackCount = 1 }: Props) {
  const presences = useGlobalPresenceSnapshot()
  const count = uniqueAdmins(presences).length || fallbackCount

  return (
    <>
      <div className="val" suppressHydrationWarning>{count}</div>
      <div className="sub" suppressHydrationWarning>{count === 1 ? '1 admin online now' : `${count} admins online now`}</div>
    </>
  )
}

export function OnlineAdminsList() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const presences = useGlobalPresenceSnapshot()
  const admins = useMemo(() => uniqueAdmins(presences), [presences])

  if (!mounted || admins.length === 0) {
    return <div className="muted" style={{ fontSize: 13 }}>No admins online right now.</div>
  }

  return (
    <div className="col" style={{ gap: 8 }}>
      {admins.map(a => {
        const isScoring = !!a.current_event_id
        return (
          <div key={a.admin_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0' }}>
            <div style={{ position: 'relative' }}>
              <div className={`avatar ${getAvatarColor(a.admin_name)}`} style={{ width: 34, height: 34, overflow: 'hidden', padding: 0 }}>
                {a.admin_avatar_url
                  ? <img src={a.admin_avatar_url} alt={a.admin_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : getInitials(a.admin_name)
                }
              </div>
              <span style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, borderRadius: '50%', background: isScoring ? 'var(--coral)' : 'var(--voxel)', border: '2px solid var(--surface)' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{a.admin_name}</div>
              <div className="muted" style={{ fontSize: 11 }}>
                {isScoring ? `Scoring ${a.current_event_name ?? 'an event'}` : a.admin_role === 'super_admin' ? 'Super Admin online' : 'Admin online'}
              </div>
            </div>
            {isScoring && <span className="badge live"><span className="pulse" />Live</span>}
          </div>
        )
      })}
    </div>
  )
}
