import { useState } from 'react'
import { Check, Download, Plus, Trash2 } from 'lucide-react'
import { BUILTIN_THEMES, hexToHslTriplet } from '../themes'
import type { CustomThemeTokens, ShellState } from '../types'

interface ThemesViewProps {
  state: ShellState
  onSelectTheme: (themeId: string) => void
  onSaveCustomThemes: (nextThemes: CustomThemeTokens[], activateId?: string) => void
}

export function ThemesView({
  state,
  onSelectTheme,
  onSaveCustomThemes,
}: ThemesViewProps) {
  const [name, setName] = useState('My Custom Shell')
  const [bgHex, setBgHex] = useState('#100e0d')
  const [surfaceHex, setSurfaceHex] = useState('#191614')
  const [primaryHex, setPrimaryHex] = useState('#e5c07b')
  const [fgHex, setFgHex] = useState('#f7f3eb')
  const [borderHex, setBorderHex] = useState('#2d2724')

  const createCustomTheme = () => {
    if (!name.trim()) return
    const id = `custom_${Date.now()}`
    const next: CustomThemeTokens = {
      id,
      name: name.trim(),
      vars: {
        '--bg': hexToHslTriplet(bgHex),
        '--sidebar-bg': hexToHslTriplet(bgHex),
        '--bg-elevated': hexToHslTriplet(surfaceHex),
        '--bg-panel': hexToHslTriplet(surfaceHex),
        '--bg-hover': hexToHslTriplet(borderHex),
        '--primary': hexToHslTriplet(primaryHex),
        '--primary-fg': hexToHslTriplet(bgHex),
        '--fg': hexToHslTriplet(fgHex),
        '--border': hexToHslTriplet(borderHex),
      },
    }
    onSaveCustomThemes([...state.customThemes, next], id)
  }

  const exportThemeJson = (t: CustomThemeTokens) => {
    const blob = new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${t.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Themes & Customizer</h1>
          <p className="page-subtitle">
            Switch between Deadlock Mod Manager palettes or craft your own HSL token theme.
          </p>
        </div>
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 17 }}>Built-in Themes</h2>
        <div className="theme-grid">
          {BUILTIN_THEMES.map((theme) => {
            const active = state.activeThemeId === theme.id
            return (
              <button
                key={theme.id}
                id={`theme-card-${theme.id}`}
                className="theme-card"
                onClick={() => onSelectTheme(theme.id)}
              >
                <div
                  className="theme-preview-bar"
                  style={{ background: theme.swatchBg }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        background: theme.swatchAccent,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 12,
                        fontFamily: 'var(--font-mono)',
                        color: '#f5f2eb',
                      }}
                    >
                      pak01_dir.vpk
                    </span>
                  </div>
                  {active && (
                    <span className="tag-chip installed">
                      <Check size={11} /> Active
                    </span>
                  )}
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 }}>
                    {theme.name}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
                    {theme.tagline}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {state.customThemes.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 17 }}>Your Saved Custom Themes</h2>
          <div className="theme-grid">
            {state.customThemes.map((ct) => {
              const active = state.activeThemeId === ct.id
              return (
                <div key={ct.id} className="theme-card" style={{ cursor: 'default' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>
                      {ct.name}
                    </strong>
                    {active && <span className="tag-chip installed">Active</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => onSelectTheme(ct.id)}
                    >
                      Apply
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => exportThemeJson(ct)}
                    >
                      <Download size={12} /> JSON
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => {
                        const rest = state.customThemes.filter((x) => x.id !== ct.id)
                        onSaveCustomThemes(rest, active ? 'default' : undefined)
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Custom Theme Builder */}
      <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h2 style={{ fontSize: 17 }}>Theme Builder</h2>
          <p style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
            All UI components read directly from CSS HSL custom properties in{' '}
            <code className="mono">src/themes.ts</code> & <code className="mono">src/index.css</code>.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 12,
          }}
        >
          <div>
            <label style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>Theme Name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ width: '100%', marginTop: 4 }}
            />
          </div>
          {[
            { label: 'Canvas Background', val: bgHex, set: setBgHex },
            { label: 'Elevated Surface', val: surfaceHex, set: setSurfaceHex },
            { label: 'Primary Accent', val: primaryHex, set: setPrimaryHex },
            { label: 'Foreground Text', val: fgHex, set: setFgHex },
            { label: 'Hairline Border', val: borderHex, set: setBorderHex },
          ].map((item) => (
            <div key={item.label}>
              <label style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>{item.label}</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <input
                  type="color"
                  value={item.val}
                  onChange={(e) => item.set(e.target.value)}
                  style={{
                    width: 36,
                    height: 32,
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 5,
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                />
                <input
                  className="input mono"
                  value={item.val}
                  onChange={(e) => item.set(e.target.value)}
                  style={{ width: '100%', fontSize: 12 }}
                />
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            id="btn-save-custom-theme"
            className="btn btn-primary"
            onClick={createCustomTheme}
          >
            <Plus size={14} /> Save & Activate Custom Theme
          </button>
        </div>
      </section>
    </div>
  )
}
