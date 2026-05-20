import React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icons'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  helper?: string
  error?: string
  required?: boolean
  iconLeft?: string
  iconRight?: string
  onIconRightClick?: () => void
}

export function Input({
  label,
  helper,
  error,
  required,
  iconLeft,
  iconRight,
  onIconRightClick,
  className,
  id,
  ...props
}: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="field">
      {label && (
        <label htmlFor={inputId}>
          {label}
          {required && <span className="req">*</span>}
        </label>
      )}
      <div className={iconLeft || iconRight ? 'input-with-icon' : undefined}>
        {iconLeft && <Icon name={iconLeft} size={16} />}
        <input
          id={inputId}
          className={cn('input', error && 'invalid', className)}
          {...props}
        />
        {iconRight && (
          <span className="tail" onClick={onIconRightClick} role={onIconRightClick ? 'button' : undefined}>
            <Icon name={iconRight} size={16} />
          </span>
        )}
      </div>
      {helper && !error && <span className="helper">{helper}</span>}
      {error && <span className="err">{error}</span>}
    </div>
  )
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  helper?: string
  error?: string
  required?: boolean
}

export function Textarea({ label, helper, error, required, id, className, ...props }: TextareaProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="field">
      {label && (
        <label htmlFor={inputId}>
          {label}
          {required && <span className="req">*</span>}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn('input', error && 'invalid', className)}
        {...props}
      />
      {helper && !error && <span className="helper">{helper}</span>}
      {error && <span className="err">{error}</span>}
    </div>
  )
}
