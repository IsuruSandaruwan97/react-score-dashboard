'use client'

import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth/client'
import { Sidebar } from './Sidebar'
import type { Admin, SiteConfig } from '@/types'

interface LogoutButtonProps {
  admin: Admin
  siteConfig: SiteConfig | null
}

export function SidebarWithLogout({ admin, siteConfig }: LogoutButtonProps) {
  const router = useRouter()

  async function handleLogout() {
    await authClient.signOut()
    router.push('/login')
  }

  return <Sidebar admin={admin} siteConfig={siteConfig} onLogout={handleLogout} />
}
