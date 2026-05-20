'use client'

import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth/client'
import { Sidebar } from './Sidebar'
import type { Admin } from '@/types'

interface LogoutButtonProps {
  admin: Admin
}

export function SidebarWithLogout({ admin }: LogoutButtonProps) {
  const router = useRouter()

  async function handleLogout() {
    await authClient.signOut()
    router.push('/login')
  }

  return <Sidebar admin={admin} onLogout={handleLogout} />
}
