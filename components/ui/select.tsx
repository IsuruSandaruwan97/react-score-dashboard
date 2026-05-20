'use client'
import { useState, useEffect, useRef } from 'react'
import { Icon } from './icons'
import { cn } from '@/lib/utils'

interface SelectOption {
  value: string
  label: string
  hint?: string
  swatch?: string
}

interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: (SelectOption | string)[]
  placeholder?: string
  width?: number | string
  sm?: boolean
  disabled?: boolean
  label?: string
  error?: string
  required?: boolean
}

export function Select({ value, onChange, options, placeholder, width, sm, disabled, label, error, required }: SelectProps) {
  const norm: SelectOption[] = options.map(o => typeof o === 'string' ? { value: o, label: o } : o)
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState(-1)
  const wrapRef = useRef<HTMLDivElement>(null)
  const current = norm.find(o => o.value === value)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      else if (e.key === 'ArrowDown') { e.preventDefault(); setHover(h => Math.min(norm.length - 1, h + 1)) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setHover(h => Math.max(0, h - 1)) }
      else if (e.key === 'Enter' && hover >= 0) { onChange(norm[hover].value); setOpen(false) }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open, hover, norm, onChange])

  useEffect(() => { if (open) setHover(norm.findIndex(o => o.value === value)) }, [open, value, norm])

  const inner = (
    <div
      ref={wrapRef}
      className={cn('bbsel', open && 'open', sm && 'sm', disabled && 'disabled')}
      style={{ width }}
    >
      <button type="button" className="bbsel-trigger" onClick={() => !disabled && setOpen(!open)}>
        {current?.swatch && <span className="bbsel-swatch" style={{ background: current.swatch }} />}
        <span className="bbsel-value">{current ? current.label : <span className="muted">{placeholder ?? 'Select…'}</span>}</span>
        <Icon name="chevD" size={14} className="bbsel-caret" />
      </button>
      {open && (
        <div className="bbsel-menu">
          {norm.map((o, i) => (
            <button
              key={o.value}
              type="button"
              className={cn('bbsel-opt', o.value === value && 'selected', i === hover && 'hover')}
              onClick={() => { onChange(o.value); setOpen(false) }}
              onMouseEnter={() => setHover(i)}
            >
              {o.swatch && <span className="bbsel-swatch" style={{ background: o.swatch }} />}
              <span style={{ flex: 1, textAlign: 'left' }}>
                {o.label}
                {o.hint && <span className="muted" style={{ fontSize: 11, marginLeft: 6 }}>{o.hint}</span>}
              </span>
              {o.value === value && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
      <style>{`
        .bbsel { position: relative; display: inline-block; }
        .bbsel.disabled { opacity: 0.5; pointer-events: none; }
        .bbsel-trigger { width: 100%; display: flex; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border-strong); color: var(--text); padding: 11px 14px; border-radius: 11px; font-size: 14px; font-weight: 500; cursor: pointer; transition: border 0.15s, background 0.15s; }
        .bbsel.sm .bbsel-trigger { padding: 7px 12px; font-size: 12.5px; border-radius: 9px; }
        .bbsel-trigger:hover { background: var(--surface-2); }
        .bbsel.open .bbsel-trigger { border-color: var(--coral); background: var(--surface-2); }
        .bbsel-value { flex: 1; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .bbsel-caret { color: var(--text-3); transition: transform 0.2s; flex-shrink: 0; }
        .bbsel.open .bbsel-caret { transform: rotate(180deg); color: var(--coral); }
        .bbsel-swatch { width: 14px; height: 14px; border-radius: 4px; flex-shrink: 0; box-shadow: inset 0 -2px 0 rgba(0,0,0,0.15); }
        .bbsel-menu { position: absolute; top: calc(100% + 6px); left: 0; right: 0; background: #1a0a0c; border: 1px solid var(--border-strong); border-radius: 12px; padding: 5px; z-index: 100; box-shadow: 0 16px 32px -12px rgba(0,0,0,0.55); max-height: 280px; overflow-y: auto; animation: bbsel-in 0.14s ease; }
        @keyframes bbsel-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .bbsel-opt { width: 100%; display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: 8px; font-size: 13.5px; font-weight: 500; color: var(--text-2); background: transparent; cursor: pointer; text-align: left; transition: background 0.12s, color 0.12s; }
        .bbsel-opt.hover { background: var(--surface-2); color: var(--text); }
        .bbsel-opt.selected { color: var(--coral); }
        .bbsel-opt.selected.hover { color: var(--coral); background: rgba(236,87,81,0.1); }
        .bbsel-menu::-webkit-scrollbar { width: 6px; }
        .bbsel-menu::-webkit-scrollbar-thumb { background: var(--surface-2); border-radius: 3px; }
      `}</style>
    </div>
  )

  if (label) {
    return (
      <div className="field">
        <label>{label}{required && <span className="req">*</span>}</label>
        {inner}
        {error && <span className="err">{error}</span>}
      </div>
    )
  }
  return inner
}
