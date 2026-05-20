import React from 'react'
import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'ghost' | 'danger' | 'voxel'
  size?: 'default' | 'sm' | 'xs' | 'icon'
  loading?: boolean
}

export function Button({
  variant = 'default',
  size = 'default',
  loading = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const variantClass = {
    default: '',
    primary: 'primary',
    ghost: 'ghost',
    danger: 'danger',
    voxel: 'voxel',
  }[variant]

  const sizeClass = {
    default: '',
    sm: 'sm',
    xs: 'xs',
    icon: 'icon-only',
  }[size]

  return (
    <button
      className={cn('btn', variantClass, sizeClass, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <span style={{ opacity: 0.6 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 0.8s linear infinite' }}>
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
          </span>
          {children}
        </>
      ) : children}
    </button>
  )
}
