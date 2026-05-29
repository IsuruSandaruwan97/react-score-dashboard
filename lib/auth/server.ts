import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import type { Admin } from '@/types'

export const getCurrentSession = cache(async () => {
  const reqHeaders = await headers()
  return auth.api.getSession({ headers: reqHeaders })
})

export const getCurrentAdmin = cache(async (): Promise<Admin | null> => {
  const session = await getCurrentSession()
  if (!session?.user) {
    return null
  }

  const supabase = createServiceClient()
  const { data: admin } = await supabase
    .from('user')
    .select('*')
    .eq('id', session.user.id)
    .single()

  if (admin) {
    await supabase.from('user').update({ last_active_at: new Date().toISOString() }).eq('id', session.user.id)
  }

  return (admin as Admin | null) ?? null
})

export async function requireCurrentAdmin(): Promise<Admin> {
  const admin = await getCurrentAdmin()
  if (!admin || !admin.is_active) {
    redirect('/login')
  }

  return admin
}

export async function requireSuperAdmin(): Promise<Admin> {
  const admin = await requireCurrentAdmin()
  if (admin.role !== 'super_admin') {
    redirect('/dashboard')
  }

  return admin
}
