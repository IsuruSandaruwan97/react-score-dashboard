'use client'

import { createContext, useContext, useState } from 'react'
import type { Admin } from '@/types'

interface AdminContextValue {
  admin: Admin
  updateAdmin: (updates: Partial<Admin>) => void
}

const AdminContext = createContext<AdminContextValue | null>(null)

export function AdminProvider({ admin: initialAdmin, children }: { admin: Admin; children: React.ReactNode }) {
  const [admin, setAdmin] = useState(initialAdmin)

  function updateAdmin(updates: Partial<Admin>) {
    setAdmin(prev => ({ ...prev, ...updates }))
  }

  return <AdminContext.Provider value={{ admin, updateAdmin }}>{children}</AdminContext.Provider>
}

export function useAdmin(): Admin {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider')
  return ctx.admin
}

export function useUpdateAdmin(): (updates: Partial<Admin>) => void {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useUpdateAdmin must be used within AdminProvider')
  return ctx.updateAdmin
}
