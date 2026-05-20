'use client'
import type { Admin } from '@/types'

interface TopBarProps {
  title: string
  admin: Admin
}

export function TopBar({ title, admin }: TopBarProps) {
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <header className="bb-topbar">
      <div className="bb-greet">
        <span className="crumb">{title}</span>
        <h1>
          {greet}, <b>{admin.name}</b>
          <span className={`bb-role-badge${admin.role === 'admin' ? ' admin' : ''}`}>
            {admin.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}
          </span>
        </h1>
      </div>
    </header>
  )
}
