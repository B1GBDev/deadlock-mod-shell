import { useState } from 'react'
import { Check, ClipboardCopy, FileCode2, RotateCcw, Upload } from 'lucide-react'
import {
  CROSSHAIR_PRESETS,
  formatCrosshairCommand,
  parseCrosshairCommand,
} from '../constants'
import type { CrosshairConfig } from '../types'

interface CrosshairViewProps {
  crosshair: CrosshairConfig
  autoexecPath: string
  busy: boolean
  onSaveCrosshair: (next: CrosshairConfig, writeAutoexec: boolean) => void
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('')
  )
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const c = hex.replace('#', '')
  return {
    r: Number.parseInt(c.slice(0, 2), 16) || 0,
    g: Number.parseInt(c.slice(2, 4), 16) || 0,
    b: Number.parseInt(c.slice(4, 6), 16) || 0,
  }
}

export function CrosshairView({
  crosshair,
  autoexecPath,
  busy,
  onSaveCrosshair,
}: CrosshairViewProps) {
  const [draft, setDraft] = useState<CrosshairConfig>(crosshair)
  const [stageBg, setStageBg] = useState<'street' | 'dark' | 'light'>('street')
  const [copied, setCopied] = useState(false)
  const [importText, setImportText] = useState('')
  const [showImport, setShowImport] = useState(false)

  const commandStr = formatCrosshairCommand(draft)
  const rgbCss = `rgb(${draft.color.r}, ${draft.color.g}, ${draft.color.b})`

  // Scale reticle 2x on preview stage so sub-pixel changes are crystal clear
  const scale = 2
  const pipW = Math.max(1, draft.width * scale)
  const pipL = Math.max(2, draft.height * scale)
  const gapPx = (draft.gap + 4) * scale
  const dotSize = Math.max(4, pipW + 2)

  const copyCommand = () => {
    navigator.clipboard.writeText(commandStr)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Crosshair Studio</h1>
          <p className="page-subtitle">
            Build your Deadlock reticle, copy console convars, or write directly to{' '}
            <code className="mono">cfg/autoexec.cfg</code>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="btn-import-crosshair"
            className="btn"
            onClick={() => setShowImport((v) => !v)}
          >
            <Upload size={14} /> Import String
          </button>
          <button
            id="btn-copy-crosshair"
            className="btn"
            onClick={copyCommand}
          >
            {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
            <span>{copied ? 'Copied Convars' : 'Copy Console String'}</span>
          </button>
          <button
            id="btn-write-autoexec"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => onSaveCrosshair(draft, true)}
          >
            <FileCode2 size={14} />
            <span>Save & Write autoexec.cfg</span>
          </button>
        </div>
      </div>

      {showImport && (
        <div
          className="surface surface-padded"
          style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}
        >
          <input
            id="input-parse-crosshair"
            className="input mono"
            placeholder="Paste citadel_crosshair_color_r ... string here"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            style={{ flex: 1, minWidth: 260, fontSize: 12 }}
          />
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!importText.trim()) return
              setDraft(parseCrosshairCommand(importText, draft))
              setImportText('')
              setShowImport(false)
            }}
          >
            Apply String
          </button>
        </div>
      )}

      <div className="crosshair-layout">
        {/* Left: Interactive Stage + Presets + Output */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            className="crosshair-stage"
            style={
              stageBg === 'street'
                ? { backgroundImage: 'url(/assets/crosshair-stage.jpg)' }
                : stageBg === 'light'
                  ? { background: 'linear-gradient(135deg, #d7d2c8, #9e978b)' }
                  : { background: '#0c0b0b' }
            }
          >
            {/* Stage switcher overlay */}
            <div
              style={{
                position: 'absolute',
                top: 12,
                left: 12,
                display: 'flex',
                gap: 4,
                background: 'rgba(12, 10, 9, 0.78)',
                padding: 4,
                borderRadius: 6,
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              {(['street', 'dark', 'light'] as const).map((mode) => (
                <button
                  key={mode}
                  className={`pill-tab ${stageBg === mode ? 'active' : ''}`}
                  onClick={() => setStageBg(mode)}
                  style={{ fontSize: 11.5 }}
                >
                  {mode === 'street'
                    ? 'Cursed Avenue'
                    : mode === 'dark'
                      ? 'Shadow Test'
                      : 'Sky Contrast'}
                </button>
              ))}
            </div>

            {/* Live Crosshair Renderer */}
            <div style={{ position: 'relative', width: 160, height: 160 }}>
              {/* Top Pip */}
              {draft.pipOpacity > 0 && (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: `calc(50% - ${gapPx + pipL}px)`,
                      width: pipW,
                      height: pipL,
                      transform: 'translateX(-50%)',
                      backgroundColor: rgbCss,
                      opacity: draft.pipOpacity,
                      boxShadow: draft.pipBorder ? '0 0 0 1px rgba(0,0,0,0.88)' : 'none',
                    }}
                  />
                  {/* Bottom Pip */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: `calc(50% + ${gapPx}px)`,
                      width: pipW,
                      height: pipL,
                      transform: 'translateX(-50%)',
                      backgroundColor: rgbCss,
                      opacity: draft.pipOpacity,
                      boxShadow: draft.pipBorder ? '0 0 0 1px rgba(0,0,0,0.88)' : 'none',
                    }}
                  />
                  {/* Left Pip */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: `calc(50% - ${gapPx + pipL}px)`,
                      width: pipL,
                      height: pipW,
                      transform: 'translateY(-50%)',
                      backgroundColor: rgbCss,
                      opacity: draft.pipOpacity,
                      boxShadow: draft.pipBorder ? '0 0 0 1px rgba(0,0,0,0.88)' : 'none',
                    }}
                  />
                  {/* Right Pip */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: `calc(50% + ${gapPx}px)`,
                      width: pipL,
                      height: pipW,
                      transform: 'translateY(-50%)',
                      backgroundColor: rgbCss,
                      opacity: draft.pipOpacity,
                      boxShadow: draft.pipBorder ? '0 0 0 1px rgba(0,0,0,0.88)' : 'none',
                    }}
                  />
                </>
              )}

              {/* Center Dot */}
              {draft.dotOpacity > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: dotSize,
                    height: dotSize,
                    borderRadius: '50%',
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: rgbCss,
                    opacity: draft.dotOpacity,
                    boxShadow:
                      draft.dotOutlineOpacity > 0
                        ? `0 0 0 1.5px rgba(0,0,0,${draft.dotOutlineOpacity})`
                        : 'none',
                  }}
                />
              )}
            </div>
          </div>

          {/* Presets */}
          <div className="surface surface-padded">
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 10 }}>
              Quick Presets
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {CROSSHAIR_PRESETS.map((p) => (
                <button
                  key={p.id}
                  className="btn btn-sm"
                  onClick={() => setDraft({ ...p.config, color: { ...p.config.color } })}
                  title={p.note}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: `rgb(${p.config.color.r},${p.config.color.g},${p.config.color.b})`,
                    }}
                  />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Console Command Output */}
          <div className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--fg-muted))' }}>
                Generated Source 2 Console String
              </span>
              <span className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                Target: {autoexecPath}
              </span>
            </div>
            <textarea
              readOnly
              className="textarea mono"
              rows={3}
              value={commandStr}
              style={{ width: '100%', fontSize: 11.5, resize: 'vertical' }}
            />
          </div>
        </div>

        {/* Right: Parameter Controls */}
        <div
          className="surface surface-padded"
          style={{ display: 'flex', flexDirection: 'column', gap: 15 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 16 }}>Reticle Parameters</h2>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() =>
                setDraft({
                  ...CROSSHAIR_PRESETS[0].config,
                  color: { ...CROSSHAIR_PRESETS[0].config.color },
                })
              }
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13 }}>Reticle Color (RGB)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="color"
                value={rgbToHex(draft.color.r, draft.color.g, draft.color.b)}
                onChange={(e) =>
                  setDraft({ ...draft, color: hexToRgb(e.target.value) })
                }
                style={{
                  width: 34,
                  height: 28,
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 4,
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              />
              <span className="mono" style={{ fontSize: 12 }}>
                {draft.color.r}, {draft.color.g}, {draft.color.b}
              </span>
            </div>
          </div>

          <div className="slider-row">
            <div className="slider-label-line">
              <span>Pip Thickness (Width)</span>
              <span className="mono">{draft.width}</span>
            </div>
            <input
              type="range"
              min={1}
              max={16}
              step={1}
              value={draft.width}
              onChange={(e) => setDraft({ ...draft, width: Number(e.target.value) })}
            />
          </div>

          <div className="slider-row">
            <div className="slider-label-line">
              <span>Pip Length (Height)</span>
              <span className="mono">{draft.height}</span>
            </div>
            <input
              type="range"
              min={1}
              max={28}
              step={1}
              value={draft.height}
              onChange={(e) => setDraft({ ...draft, height: Number(e.target.value) })}
            />
          </div>

          <div className="slider-row">
            <div className="slider-label-line">
              <span>Center Gap</span>
              <span className="mono">{draft.gap}</span>
            </div>
            <input
              type="range"
              min={-4}
              max={20}
              step={1}
              value={draft.gap}
              onChange={(e) => setDraft({ ...draft, gap: Number(e.target.value) })}
            />
          </div>

          <div className="slider-row">
            <div className="slider-label-line">
              <span>Pip Opacity</span>
              <span className="mono">{draft.pipOpacity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={draft.pipOpacity}
              onChange={(e) =>
                setDraft({ ...draft, pipOpacity: Number(e.target.value) })
              }
            />
          </div>

          <div className="slider-row">
            <div className="slider-label-line">
              <span>Center Dot Opacity</span>
              <span className="mono">{draft.dotOpacity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={draft.dotOpacity}
              onChange={(e) =>
                setDraft({ ...draft, dotOpacity: Number(e.target.value) })
              }
            />
          </div>

          <div className="slider-row">
            <div className="slider-label-line">
              <span>Dot Outline Opacity</span>
              <span className="mono">{draft.dotOutlineOpacity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={draft.dotOutlineOpacity}
              onChange={(e) =>
                setDraft({ ...draft, dotOutlineOpacity: Number(e.target.value) })
              }
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 6,
              borderTop: '1px solid hsl(var(--border))',
            }}
          >
            <span style={{ fontSize: 13 }}>Pip Black Outline</span>
            <button
              className={`switch ${draft.pipBorder ? 'on' : ''}`}
              onClick={() => setDraft({ ...draft, pipBorder: !draft.pipBorder })}
            >
              <span className="switch-knob" />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>Static Gap (Disable Bloom)</span>
            <button
              className={`switch ${draft.pipGapStatic ? 'on' : ''}`}
              onClick={() => setDraft({ ...draft, pipGapStatic: !draft.pipGapStatic })}
            >
              <span className="switch-knob" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
