'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icons'
import type { Admin } from '@/types'

interface TopBarProps {
  title: string
  admin: Admin
}

export function TopBar({ title, admin }: TopBarProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = admin.name.split(' ')[0]

  return (
    <header className="bb-topbar">
      <div className="bb-greet">
        <span className="crumb">{title}</span>
        <h1>
          {greet}, <b>{firstName}</b>
          <span className={`bb-role-badge${admin.role === 'admin' ? ' admin' : ''}`}>
            {admin.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}
          </span>
        </h1>
      </div>
      <div className="bb-search" onClick={() => setSearchOpen(true)}>
        <Icon name="search" size={16} />
        <input
          placeholder="Search events, players, admins…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>
      <div className="bb-top-actions">
        <button className="bb-icon-btn">
          <Icon name="cart" size={18} />
        </button>
        <button className="bb-icon-btn">
          <Icon name="bell" size={18} />
          <span className="dot" />
        </button>
        <Link href="/dashboard/profile" className="bb-icon-btn" style={{ textDecoration: 'none' }}>
          <Icon name="players" size={18} />
        </Link>
      </div>
    </header>
  )
}
