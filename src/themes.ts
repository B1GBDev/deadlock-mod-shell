import type { CustomThemeTokens, ThemePreset } from './types'

export const BUILTIN_THEMES: ThemePreset[] = [
  {
    id: 'default',
    name: '1950s Cursed Apple (Amber Hand)',
    tagline: 'Deadlock speakeasy mahogany, oxidized Art-Deco brass & newsprint cream',
    swatchBg: '#120d0a',
    swatchAccent: '#d9b36c',
    vars: {
      '--bg': '24 26% 5.5%',
      '--bg-elevated': '24 22% 8.8%',
      '--bg-panel': '24 19% 11.8%',
      '--bg-hover': '25 18% 15.5%',
      '--sidebar-bg': '24 28% 4.5%',
      '--fg': '39 54% 92%',
      '--fg-muted': '34 16% 62%',
      '--primary': '38 58% 66%',
      '--primary-fg': '24 30% 6%',
      '--secondary': '24 18% 14.5%',
      '--border': '32 22% 19%',
      '--success': '150 48% 52%',
      '--warning': '36 86% 60%',
      '--danger': '8 72% 58%',
    },
    backdropGradient:
      'radial-gradient(ellipse 80% 55% at 15% 0%, hsla(34, 65%, 42%, 0.14), transparent 62%), radial-gradient(ellipse 65% 50% at 95% 100%, hsla(185, 45%, 35%, 0.08), transparent 55%)',
  },
  {
    id: 'sapphire-flame',
    name: '1950s Sapphire Flame',
    tagline: 'Harbor iron & oxidized verdigris teal paired with ritual brass',
    swatchBg: '#091214',
    swatchAccent: '#5eb8c9',
    vars: {
      '--bg': '192 36% 5.5%',
      '--bg-elevated': '192 30% 8.8%',
      '--bg-panel': '192 26% 12%',
      '--bg-hover': '192 24% 16%',
      '--sidebar-bg': '194 38% 4.5%',
      '--fg': '40 45% 93%',
      '--fg-muted': '190 14% 62%',
      '--primary': '190 50% 60%',
      '--primary-fg': '194 40% 6%',
      '--secondary': '192 22% 15%',
      '--border': '190 22% 19%',
      '--success': '152 52% 52%',
      '--warning': '38 86% 62%',
      '--danger': '8 72% 58%',
    },
    backdropGradient:
      'radial-gradient(ellipse 80% 55% at 10% 0%, hsla(190, 58%, 40%, 0.14), transparent 60%), radial-gradient(ellipse 60% 50% at 95% 100%, hsla(38, 60%, 45%, 0.08), transparent 55%)',
  },
  {
    id: 'broadsheet',
    name: '1952 New York Gazette (Print)',
    tagline: 'Aged 1950s broadsheet newsprint paper with dark letterpress ink',
    swatchBg: '#ebe0c9',
    swatchAccent: '#8c3b20',
    vars: {
      '--bg': '39 42% 86%',
      '--bg-elevated': '39 46% 90%',
      '--bg-panel': '39 38% 83%',
      '--bg-hover': '38 32% 78%',
      '--sidebar-bg': '38 36% 82%',
      '--fg': '24 32% 12%',
      '--fg-muted': '26 18% 36%',
      '--primary': '16 64% 34%',
      '--primary-fg': '39 50% 95%',
      '--secondary': '38 30% 79%',
      '--border': '32 24% 68%',
      '--success': '148 56% 30%',
      '--warning': '32 82% 36%',
      '--danger': '4 68% 42%',
    },
    backdropGradient:
      'radial-gradient(ellipse 80% 50% at 50% 0%, hsla(36, 45%, 75%, 0.4), transparent 70%)',
  },
  {
    id: 'bloodmoon',
    name: 'Seventh Moon Syndicate',
    tagline: 'Charred obsidian speakeasy with crimson wax-seal accents',
    swatchBg: '#12090b',
    swatchAccent: '#d94854',
    vars: {
      '--bg': '350 20% 5.5%',
      '--bg-elevated': '350 18% 8.8%',
      '--bg-panel': '350 16% 11.5%',
      '--bg-hover': '350 16% 15.5%',
      '--sidebar-bg': '350 24% 4.5%',
      '--fg': '38 40% 94%',
      '--fg-muted': '350 10% 62%',
      '--primary': '354 68% 58%',
      '--primary-fg': '0 0% 98%',
      '--secondary': '350 16% 14%',
      '--border': '352 22% 19%',
      '--success': '145 52% 52%',
      '--warning': '38 88% 60%',
      '--danger': '354 78% 60%',
    },
    backdropGradient:
      'radial-gradient(ellipse 80% 55% at 0% 0%, hsla(354, 72%, 42%, 0.13), transparent 55%)',
  },
  {
    id: 'nightshift',
    name: 'Brooklyn Tram Nightshift',
    tagline: 'Midnight bridge steel paired with warm streetlamp amber',
    swatchBg: '#0b1017',
    swatchAccent: '#e5b15c',
    vars: {
      '--bg': '216 30% 6.5%',
      '--bg-elevated': '216 26% 9.5%',
      '--bg-panel': '216 24% 12.5%',
      '--bg-hover': '216 22% 16%',
      '--sidebar-bg': '218 34% 5%',
      '--fg': '40 42% 94%',
      '--fg-muted': '215 14% 63%',
      '--primary': '38 74% 64%',
      '--primary-fg': '218 35% 7%',
      '--secondary': '216 22% 15%',
      '--border': '216 20% 19%',
      '--success': '152 56% 52%',
      '--warning': '38 90% 60%',
      '--danger': '8 72% 58%',
    },
  },
  {
    id: 'oled',
    name: 'Darkroom OLED',
    tagline: 'True zero-lift pitch black with muted silver-halide brass',
    swatchBg: '#000000',
    swatchAccent: '#d8c497',
    vars: {
      '--bg': '0 0% 0%',
      '--bg-elevated': '0 0% 4.8%',
      '--bg-panel': '0 0% 7.5%',
      '--bg-hover': '0 0% 11.5%',
      '--sidebar-bg': '0 0% 0%',
      '--fg': '38 35% 91%',
      '--fg-muted': '0 0% 60%',
      '--primary': '40 45% 70%',
      '--primary-fg': '0 0% 0%',
      '--secondary': '0 0% 10%',
      '--border': '0 0% 17%',
      '--success': '145 50% 50%',
      '--warning': '40 85% 58%',
      '--danger': '8 70% 56%',
    },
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
  if (clean.length !== 6) return '38 58% 66%'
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
