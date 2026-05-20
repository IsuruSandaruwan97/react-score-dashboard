import type { SupabaseClient } from '@supabase/supabase-js'
import type { Admin, AuditAction } from '@/types'

interface LogActionParams {
  supabase: SupabaseClient
  admin: Pick<Admin, 'id' | 'name' | 'role'>
  action: AuditAction
  targetType?: string
  targetId?: string
  details: string
  ipAddress?: string
}

export async function logAction({
  supabase,
  admin,
  action,
  targetType,
  targetId,
  details,
  ipAddress,
}: LogActionParams): Promise<void> {
  await supabase.from('audit_logs').insert({
    admin_id: admin.id,
    admin_name: admin.name,
    admin_role: admin.role,
    action,
    target_type: targetType ?? null,
    target_id: targetId ?? null,
    details,
    ip_address: ipAddress ?? null,
  })
}

export async function logFailedLogin({
  supabase,
  email,
  ipAddress,
}: {
  supabase: SupabaseClient
  email: string
  ipAddress?: string
}): Promise<void> {
  await supabase.from('audit_logs').insert({
    admin_id: null,
    admin_name: email,
    admin_role: 'unknown',
    action: 'LOGIN' as AuditAction,
    target_type: null,
    target_id: null,
    details: `Failed login attempt for ${email}`,
    ip_address: ipAddress ?? null,
  })
}

export function getIpFromRequest(request: Request): string {
  return (
    request.headers.get('x-forwarded-for') ??
    request.headers.get('x-real-ip') ??
    'unknown'
  )
}
