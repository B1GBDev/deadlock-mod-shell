import type { CustomThemeTokens, ThemePreset } from './types'

export const BUILTIN_THEMES: ThemePreset[] = [
  {
    id: 'default',
    name: 'Default (Cursed Brass)',
    tagline: 'Deadlock signature warm espresso obsidian & antique brass',
    swatchBg: '#110f0e',
    swatchAccent: '#e5ce9e',
    vars: {
      '--bg': '20 9% 6%',
      '--bg-elevated': '20 8% 9%',
      '--bg-panel': '20 8% 11.5%',
      '--bg-hover': '22 9% 15%',
      '--sidebar-bg': '20 10% 5%',
      '--fg': '38 65% 96%',
      '--fg-muted': '30 10% 63%',
      '--primary': '42 60% 78%',
      '--primary-fg': '20 12% 7%',
      '--secondary': '20 10% 15%',
      '--border': '24 8% 16%',
      '--success': '145 58% 52%',
      '--warning': '38 90% 60%',
      '--danger': '356 75% 58%',
    },
    backdropGradient:
      'radial-gradient(ellipse 75% 50% at 15% 0%, hsla(38, 55%, 45%, 0.08), transparent 60%), radial-gradient(ellipse 60% 50% at 95% 100%, hsla(24, 45%, 35%, 0.06), transparent 55%)',
  },
  {
    id: 'bloodmoon',
    name: 'Bloodmoon',
    tagline: 'Charred obsidian surfaces with crimson syndicate accents',
    swatchBg: '#12090b',
    swatchAccent: '#e54856',
    vars: {
      '--bg': '350 18% 5.5%',
      '--bg-elevated': '350 16% 8.5%',
      '--bg-panel': '350 15% 11%',
      '--bg-hover': '350 16% 15%',
      '--sidebar-bg': '350 22% 4.5%',
      '--fg': '355 25% 95%',
      '--fg-muted': '350 10% 62%',
      '--primary': '354 78% 60%',
      '--primary-fg': '0 0% 98%',
      '--secondary': '350 16% 14%',
      '--border': '352 24% 18%',
      '--success': '145 58% 52%',
      '--warning': '38 90% 60%',
      '--danger': '354 82% 62%',
    },
    backdropGradient:
      'radial-gradient(ellipse 80% 55% at 0% 0%, hsla(354, 78%, 45%, 0.13), transparent 55%), radial-gradient(ellipse 65% 50% at 100% 100%, hsla(350, 70%, 35%, 0.09), transparent 55%)',
  },
  {
    id: 'nightshift',
    name: 'Nightshift',
    tagline: 'Midnight harbor slate paired with warm streetlamp amber',
    swatchBg: '#0b1017',
    swatchAccent: '#ebb866',
    vars: {
      '--bg': '216 32% 6.5%',
      '--bg-elevated': '216 28% 9.5%',
      '--bg-panel': '216 25% 12.5%',
      '--bg-hover': '216 24% 16%',
      '--sidebar-bg': '218 35% 5%',
      '--fg': '210 30% 95%',
      '--fg-muted': '215 15% 63%',
      '--primary': '38 78% 66%',
      '--primary-fg': '218 35% 7%',
      '--secondary': '216 22% 15%',
      '--border': '216 20% 18%',
      '--success': '152 60% 52%',
      '--warning': '38 90% 60%',
      '--danger': '356 75% 58%',
    },
    backdropGradient:
      'radial-gradient(ellipse 75% 50% at 10% 0%, hsla(212, 60%, 40%, 0.12), transparent 60%), radial-gradient(ellipse 55% 45% at 90% 95%, hsla(38, 78%, 55%, 0.07), transparent 55%)',
  },
  {
    id: 'oled',
    name: 'OLED Pure',
    tagline: 'Zero-lift true pitch black for OLED monitors with muted champagne',
    swatchBg: '#000000',
    swatchAccent: '#d8c497',
    vars: {
      '--bg': '0 0% 0%',
      '--bg-elevated': '0 0% 4.5%',
      '--bg-panel': '0 0% 7%',
      '--bg-hover': '0 0% 11%',
      '--sidebar-bg': '0 0% 0%',
      '--fg': '0 0% 92%',
      '--fg-muted': '0 0% 60%',
      '--primary': '42 45% 72%',
      '--primary-fg': '0 0% 0%',
      '--secondary': '0 0% 10%',
      '--border': '0 0% 16%',
      '--success': '145 55% 50%',
      '--warning': '40 85% 58%',
      '--danger': '356 72% 56%',
    },
  },
  {
    id: 'deadlock-api',
    name: 'Deadlock API',
    tagline: 'Deep carbon telemetry dark with signal coral highlights',
    swatchBg: '#06080c',
    swatchAccent: '#fa4454',
    vars: {
      '--bg': '220 24% 4%',
      '--bg-elevated': '220 20% 7%',
      '--bg-panel': '220 18% 10%',
      '--bg-hover': '220 16% 14%',
      '--sidebar-bg': '220 26% 3%',
      '--fg': '210 20% 94%',
      '--fg-muted': '215 12% 58%',
      '--primary': '354 94% 62%',
      '--primary-fg': '0 0% 100%',
      '--secondary': '220 16% 12%',
      '--border': '220 15% 15%',
      '--success': '150 60% 50%',
      '--warning': '38 92% 60%',
      '--danger': '354 90% 60%',
    },
    backdropGradient:
      'radial-gradient(ellipse 80% 55% at 0% 0%, rgba(250, 68, 84, 0.11), transparent 55%)',
  },
  {
    id: 'apothecary',
    name: 'Apothecary Jade',
    tagline: 'Occult botanical forest iron with oxidized verdigris & gold',
    swatchBg: '#09110e',
    swatchAccent: '#7ddba8',
    vars: {
      '--bg': '158 28% 5%',
      '--bg-elevated': '158 24% 8%',
      '--bg-panel': '158 20% 11%',
      '--bg-hover': '158 18% 14.5%',
      '--sidebar-bg': '160 30% 4%',
      '--fg': '150 25% 95%',
      '--fg-muted': '155 10% 60%',
      '--primary': '152 56% 66%',
      '--primary-fg': '160 35% 6%',
      '--secondary': '158 18% 13.5%',
      '--border': '158 16% 16.5%',
      '--success': '152 62% 54%',
      '--warning': '42 86% 62%',
      '--danger': '356 75% 58%',
    },
    backdropGradient:
      'radial-gradient(ellipse 75% 50% at 10% 0%, hsla(152, 55%, 42%, 0.1), transparent 58%)',
  },
]

export function applyThemeToDocument(
  themeId: string,
  customThemes: CustomThemeTokens[] = [],
): void {
  const custom = customThemes.find((t) => t.id === themeId)
  const builtin = BUILTIN_THEMES.find((t) => t.id === themeId) ?? BUILTIN_THEMES[0]
  const vars = custom ? { ...BUILTIN_THEMES[0].vars, ...custom.vars } : builtin.vars

  const root = document.documentElement
  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val)
  }
  root.style.setProperty(
    '--backdrop-gradient',
    custom ? 'none' : builtin.backdropGradient || 'none',
  )
}

export function hexToHslTriplet(hex: string): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return '42 60% 78%'
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      case b:
        h = (r - g) / d + 4
        break
    }
    h /= 6
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}
