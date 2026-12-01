import type { CrosshairConfig } from './types'

export const DEADLOCK_HEROES = [
  'Abrams',
  'Bebop',
  'Billy',
  'Calico',
  'Celeste',
  'Dynamo',
  'Grey Talon',
  'Haze',
  'Holliday',
  'Infernus',
  'Ivy',
  'Kelvin',
  'Lady Geist',
  'Lash',
  'McGinnis',
  'Mina',
  'Mirage',
  'Mo & Krill',
  'Paradox',
  'Pocket',
  'Seven',
  'Shiv',
  'Sinclair',
  'Vindicta',
  'Viscous',
  'Vyper',
  'Warden',
  'Wraith',
  'Yamato',
] as const

export const MOD_CATEGORIES = [
  'All',
  'Skins',
  'HUD & UI',
  'Audio',
  'Gameplay & Misc',
] as const

export interface CrosshairPreset {
  id: string
  name: string
  note: string
  config: CrosshairConfig
}

export const CROSSHAIR_PRESETS: CrosshairPreset[] = [
  {
    id: 'brass-classic',
    name: 'Occult Brass',
    note: 'Signature warm Deadlock pips with crisp dot',
    config: {
      color: { r: 229, g: 206, b: 158 },
      pipBorder: true,
      pipGapStatic: true,
      pipOpacity: 0.9,
      width: 3,
      height: 9,
      gap: 4,
      dotOpacity: 0.85,
      dotOutlineOpacity: 0.9,
    },
  },
  {
    id: 'pro-cyan',
    name: 'High-Vis Cyan',
    note: 'Maximum contrast against brick & dusk fog',
    config: {
      color: { r: 0, g: 245, b: 212 },
      pipBorder: true,
      pipGapStatic: true,
      pipOpacity: 1,
      width: 2,
      height: 7,
      gap: 2,
      dotOpacity: 0,
      dotOutlineOpacity: 0,
    },
  },
  {
    id: 'precision-dot',
    name: 'Center Dot Only',
    note: 'Clean head-clicker dot for Vindicta & Haze',
    config: {
      color: { r: 94, g: 255, b: 130 },
      pipBorder: false,
      pipGapStatic: true,
      pipOpacity: 0,
      width: 2,
      height: 4,
      gap: 0,
      dotOpacity: 1,
      dotOutlineOpacity: 1,
    },
  },
  {
    id: 'crimson-tight',
    name: 'Bloodmoon Cross',
    note: 'Zero-gap outlined plus reticle',
    config: {
      color: { r: 255, g: 72, b: 88 },
      pipBorder: true,
      pipGapStatic: true,
      pipOpacity: 0.95,
      width: 2,
      height: 6,
      gap: -1,
      dotOpacity: 0,
      dotOutlineOpacity: 0,
    },
  },
  {
    id: 'ivory-box',
    name: 'Minimalist Pips',
    note: 'Short wide ticks with wide soul-orb sightline',
    config: {
      color: { r: 250, g: 246, b: 238 },
      pipBorder: true,
      pipGapStatic: false,
      pipOpacity: 0.85,
      width: 4,
      height: 4,
      gap: 6,
      dotOpacity: 0.7,
      dotOutlineOpacity: 0.8,
    },
  },
]

export function formatCrosshairCommand(c: CrosshairConfig): string {
  return [
    `citadel_crosshair_color_r ${c.color.r}`,
    `citadel_crosshair_color_g ${c.color.g}`,
    `citadel_crosshair_color_b ${c.color.b}`,
    `citadel_crosshair_pip_outline_border ${c.pipBorder ? 1 : 0}`,
    `citadel_crosshair_pip_gap_static ${c.pipGapStatic}`,
    `citadel_crosshair_pip_opacity ${c.pipOpacity}`,
    `citadel_crosshair_pip_width ${c.width}`,
    `citadel_crosshair_pip_height ${c.height}`,
    `citadel_crosshair_pip_gap ${c.gap}`,
    `citadel_crosshair_dot_opacity ${c.dotOpacity}`,
    `citadel_crosshair_dot_outline_opacity ${c.dotOutlineOpacity}`,
  ].join('; ')
}

export function parseCrosshairCommand(
  raw: string,
  fallback: CrosshairConfig,
): CrosshairConfig {
  const next: CrosshairConfig = {
    ...fallback,
    color: { ...fallback.color },
  }
  const parts = raw
    .split(/[;\r\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)

  for (const cmd of parts) {
    const [key, val] = cmd.split(/\s+/)
    if (!key || val === undefined) continue
    const num = Number.parseFloat(val)
    switch (key) {
      case 'citadel_crosshair_color_r':
        if (!Number.isNaN(num)) next.color.r = Math.min(255, Math.max(0, Math.round(num)))
        break
      case 'citadel_crosshair_color_g':
        if (!Number.isNaN(num)) next.color.g = Math.min(255, Math.max(0, Math.round(num)))
        break
      case 'citadel_crosshair_color_b':
        if (!Number.isNaN(num)) next.color.b = Math.min(255, Math.max(0, Math.round(num)))
        break
      case 'citadel_crosshair_pip_outline_border':
        next.pipBorder = val === 'true' || num > 0
        break
      case 'citadel_crosshair_pip_border':
        next.pipBorder = val === 'true' || num > 0
        break
      case 'citadel_crosshair_pip_gap_static':
        next.pipGapStatic = val === 'true' || num > 0
        break
      case 'citadel_crosshair_pip_opacity':
        if (!Number.isNaN(num)) next.pipOpacity = Math.min(1, Math.max(0, num))
        break
      case 'citadel_crosshair_pip_width':
        if (!Number.isNaN(num)) next.width = Math.min(24, Math.max(1, num))
        break
      case 'citadel_crosshair_pip_height':
        if (!Number.isNaN(num)) next.height = Math.min(40, Math.max(1, num))
        break
      case 'citadel_crosshair_pip_gap':
        if (!Number.isNaN(num)) next.gap = Math.min(30, Math.max(-10, num))
        break
      case 'citadel_crosshair_dot_opacity':
        if (!Number.isNaN(num)) next.dotOpacity = Math.min(1, Math.max(0, num))
        break
      case 'citadel_crosshair_dot_outline_opacity':
        if (!Number.isNaN(num)) next.dotOutlineOpacity = Math.min(1, Math.max(0, num))
        break
    }
  }
  return next
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / 1024 ** i
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function formatCompactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}
