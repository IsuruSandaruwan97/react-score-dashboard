export const THEMES: Record<string, { name: string; accent: string; accentDeep: string }> = {
  '#2d1518': { name: 'Maroon',   accent: '#ec5751', accentDeep: '#c43e3a' },
  '#1a1a2e': { name: 'Midnight', accent: '#a78bfa', accentDeep: '#7c3aed' },
  '#16213e': { name: 'Navy',     accent: '#3b82f6', accentDeep: '#1d4ed8' },
  '#0f3460': { name: 'Ocean',    accent: '#22d3ee', accentDeep: '#0891b2' },
  '#1b4332': { name: 'Forest',   accent: '#a3e635', accentDeep: '#65a30d' },
  '#3d1b1f': { name: 'Wine',     accent: '#f97316', accentDeep: '#c2410c' },
  '#4a1942': { name: 'Plum',     accent: '#ec4899', accentDeep: '#be185d' },
  '#1f1f1f': { name: 'Slate',    accent: '#f59e0b', accentDeep: '#d97706' },
}

export const DEFAULT_THEME_COLOR = '#2d1518'
export const PRESET_COLORS = Object.keys(THEMES)

function lighten(hex: string, amt: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const mix = (c: number) => Math.round(c + (255 - c) * amt)
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

function darken(hex: string, amt: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const mix = (c: number) => Math.round(c * (1 - amt))
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

function hexToRgb(hex: string) {
  const h = hex.replace('#', '')
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
}

export interface ThemeVars {
  shell: string
  shell2: string
  surface: string
  surface2: string
  surface3: string
  surfaceSoft: string
  coral: string
  coral2: string
  navBg: string
  bodyBg: string
  accent: string
}

export function getThemeVars(shellColor: string): ThemeVars {
  const normalized = shellColor.toLowerCase()
  const theme = THEMES[normalized] ?? THEMES[DEFAULT_THEME_COLOR]
  const a = hexToRgb(theme.accent)

  const shellDark = darken(normalized, 0.08)
  const navBg = `linear-gradient(180deg, ${shellDark} 0%, ${normalized} 100%)`

  // Tint the outer page bg slightly toward the accent (warm pink for coral, pale lilac for plum, etc.)
  const bodyBg = [
    `radial-gradient(120% 80% at 20% 0%, rgba(${a.r},${a.g},${a.b},0.18) 0%, transparent 60%)`,
    `radial-gradient(120% 80% at 90% 100%, rgba(${a.r},${a.g},${a.b},0.13) 0%, transparent 55%)`,
    `rgb(${Math.round(245 - (255 - a.r) * 0.05)}, ${Math.round(240 - (255 - a.g) * 0.05)}, ${Math.round(238 - (255 - a.b) * 0.05)})`,
  ].join(', ')

  return {
    shell: normalized,
    shell2: lighten(normalized, 0.04),
    surface: lighten(normalized, 0.07),
    surface2: lighten(normalized, 0.12),
    surface3: lighten(normalized, 0.18),
    surfaceSoft: lighten(normalized, 0.03),
    coral: theme.accent,
    coral2: lighten(theme.accent, 0.15),
    navBg,
    bodyBg,
    accent: theme.accent,
  }
}

export function buildThemeCss(shellColor: string): string {
  const v = getThemeVars(shellColor)
  return `
    :root {
      --shell: ${v.shell};
      --shell-2: ${v.shell2};
      --surface: ${v.surface};
      --surface-2: ${v.surface2};
      --surface-3: ${v.surface3};
      --surface-soft: ${v.surfaceSoft};
      --coral: ${v.coral};
      --coral-2: ${v.coral2};
      --nav-bg: ${v.navBg};
    }
    body { background: ${v.bodyBg}; }
  `.trim()
}

// Client-only — call only in browser context
export function applyTheme(shellColor: string) {
  const v = getThemeVars(shellColor)
  const r = document.documentElement.style
  r.setProperty('--shell', v.shell)
  r.setProperty('--shell-2', v.shell2)
  r.setProperty('--surface', v.surface)
  r.setProperty('--surface-2', v.surface2)
  r.setProperty('--surface-3', v.surface3)
  r.setProperty('--surface-soft', v.surfaceSoft)
  r.setProperty('--coral', v.coral)
  r.setProperty('--coral-2', v.coral2)
  r.setProperty('--nav-bg', v.navBg)
  document.body.style.background = v.bodyBg
}
