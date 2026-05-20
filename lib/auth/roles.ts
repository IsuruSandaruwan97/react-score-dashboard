import type { Admin } from '@/types'

export function isSuperAdmin(admin: Admin): boolean {
  return admin.role === 'super_admin'
}

export function isAdmin(admin: Admin): boolean {
  return admin.role === 'admin'
}

export function requireSuperAdmin(admin: Admin): void {
  if (!isSuperAdmin(admin)) {
    throw new Error('Unauthorized: Super Admin access required')
  }
}
