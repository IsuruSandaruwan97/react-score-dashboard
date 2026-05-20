'use client'

import { createContext, useContext } from 'react'
import type { Admin } from '@/types'

interface AdminContextValue {
  admin: Admin
}

const AdminContext = createContext<AdminContextValue | null>(null)

export function AdminProvider({ admin, children }: { admin: Admin; children: React.ReactNode }) {
  return <AdminContext.Provider value={{ admin }}>{children}</AdminContext.Provider>
}

export function useAdmin(): Admin {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider')
  return ctx.admin
}
