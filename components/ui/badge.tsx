import { cn } from '@/lib/utils'

type BadgeVariant = 'default' | 'active' | 'disabled' | 'live' | 'sky' | 'gold' | 'plum'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

export function Badge({ variant = 'default', children, className }: BadgeProps) {
  return (
    <span className={cn('badge', variant !== 'default' && variant, className)}>
      {variant === 'live' && <span className="pulse" />}
      {children}
    </span>
  )
}

type ActionTagVariant = 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'DELETE' | 'ENABLE' | 'DISABLE' | 'UPLOAD' | 'EXPORT'

export function ActionTag({ action }: { action: ActionTagVariant }) {
  return <span className={`action-tag ${action}`}>{action}</span>
}
