'use client'
import { useEffect } from 'react'
import { applyTheme } from '@/lib/theme'

export function ThemeApplier({ color }: { color: string }) {
  useEffect(() => { applyTheme(color) }, [color])
  return null
}
