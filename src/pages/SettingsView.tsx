import { useEffect, useState } from 'react'
import {
  ArchiveRestore,
  Code2,
  FolderCheck,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { api } from '../api'
import type { DiskStatus, ShellState } from '../types'

interface SettingsViewProps {
  state: ShellState
  disk: DiskStatus
  busy: boolean
  onUpdateSettings: (patch: Partial<ShellState>) => void
  onSetGameinfoMode: (mode: 'modded' | 'vanilla') => void
  onBackupGameinfo: () => void
  onRestoreGameinfo: () => void
  onClearAddons: () => void
  onSaveRawGameinfo: (content: string) => Promise<void>
}

export function SettingsView({
  state,
  disk,
  busy,
  onUpdateSettings,
  onSetGameinfoMode,
  onBackupGameinfo,
  onRestoreGameinfo,
  onClearAddons,
  onSaveRawGameinfo,
}: SettingsViewProps) {
  const [pathInput, setPathInput] = useState(state.deadlockPath)
  const [rawGameinfo, setRawGameinfo] = useState('')
  const [rawAutoexec, setRawAutoexec] = useState('')
  const [activeFileTab, setActiveFileTab] = useState<'gameinfo' | 'autoexec'>('gameinfo')

  useEffect(() => {
    setPathInput(state.deadlockPath)
  }, [state.deadlockPath])

  useEffect(() => {
    api
      .getRawConfigs()
      .then((res) => {
        setRawGameinfo(res.gameinfo)
        setRawAutoexec(res.autoexec)
      })
      .catch(() => {})
  }, [disk.gameinfoMode, disk.deadlockPath, state.lastSyncAt, state.crosshair])

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings, Disk & File Inspector</h1>
          <p className="page-subtitle">
            Point the shell at your real Steam Deadlock folder or test safely inside the built-in
            local Sandbox.
          </p>
        </div>
      </div>

      {/* Deadlock Installation Target */}
      <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 17 }}>Deadlock Directory Target</h2>
            <p style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
              Expects <code className="mono">game/citadel/gameinfo.gi</code> inside the target directory.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12.5, fontWeight: 500 }}>Use Local Sandbox</span>
            <button
              id="switch-sandbox-mode"
              className={`switch ${state.useSandbox ? 'on' : ''}`}
              disabled={busy}
              onClick={() => onUpdateSettings({ useSandbox: !state.useSandbox })}
            >
              <span className="switch-knob" />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            id="input-deadlock-path"
            className="input mono"
            value={pathInput}
            disabled={state.useSandbox}
            onChange={(e) => setPathInput(e.target.value)}
            placeholder="/home/you/.local/share/Steam/steamapps/common/Deadlock"
            style={{ flex: 1, minWidth: 280, fontSize: 12.5 }}
          />
          <button
            id="btn-save-path"
            className="btn btn-primary"
            disabled={busy || state.useSandbox}
            onClick={() =>
              onUpdateSettings({ deadlockPath: pathInput, useSandbox: false })
            }
          >
            <FolderCheck size={14} /> Apply Path
          </button>
        </div>

        {disk.detectedSteamPaths.length > 0 && (
          <div style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
            Detected Steam installs:{' '}
            {disk.detectedSteamPaths.map((p) => (
              <button
                key={p}
                className="btn btn-sm"
                style={{ marginLeft: 6 }}
                onClick={() => onUpdateSettings({ deadlockPath: p, useSandbox: false })}
              >
                Use {p}
              </button>
            ))}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 10,
            borderTop: '1px solid hsl(var(--border))',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13 }}>
              Automatically patch <code className="mono">gameinfo.gi</code> whenever syncing addons
            </span>
            <button
              className={`switch ${state.autoPatchOnSync ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ autoPatchOnSync: !state.autoPatchOnSync })
              }
            >
              <span className="switch-knob" />
            </button>
          </div>

          <span className="mono" style={{ fontSize: 12, color: disk.pathValid ? 'hsl(var(--success))' : 'hsl(var(--danger))' }}>
            {disk.pathValid ? '✓ Valid gameinfo.gi found' : '✕ gameinfo.gi missing at path'}
          </span>
        </div>
      </section>

      {/* Direct File Actions */}
      <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 17 }}>Safe File & Backup Controls</h2>
          <p style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
            Never touches <code className="mono">deadlock.exe</code> — only manages{' '}
            <code className="mono">citadel/addons/*.vpk</code> and{' '}
            <code className="mono">SearchPaths</code> in <code className="mono">gameinfo.gi</code>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            id="btn-patch-modded"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => onSetGameinfoMode('modded')}
          >
            <Sparkles size={14} /> Patch SearchPaths (Modded)
          </button>
          <button
            id="btn-patch-vanilla"
            className="btn"
            disabled={busy}
            onClick={() => onSetGameinfoMode('vanilla')}
          >
            <ShieldAlert size={14} /> Strip SearchPaths (Vanilla)
          </button>
          <button
            id="btn-backup-gameinfo"
            className="btn"
            disabled={busy}
            onClick={onBackupGameinfo}
          >
            <Save size={14} /> Create gameinfo.gi.bak
          </button>
          <button
            id="btn-restore-gameinfo"
            className="btn"
            disabled={busy || !disk.backupExists}
            onClick={onRestoreGameinfo}
          >
            <ArchiveRestore size={14} /> Restore Backup
          </button>
          <button
            id="btn-clear-all-addons"
            className="btn btn-danger"
            disabled={busy}
            onClick={onClearAddons}
          >
            <Trash2 size={14} /> Clear All Addons
          </button>
        </div>
      </section>

      {/* Live gameinfo.gi & autoexec.cfg Editor */}
      <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div className="pill-tabs">
            <button
              className={`pill-tab ${activeFileTab === 'gameinfo' ? 'active' : ''}`}
              onClick={() => setActiveFileTab('gameinfo')}
            >
              gameinfo.gi ({disk.gameinfoMode})
            </button>
            <button
              className={`pill-tab ${activeFileTab === 'autoexec' ? 'active' : ''}`}
              onClick={() => setActiveFileTab('autoexec')}
            >
              cfg/autoexec.cfg
            </button>
          </div>

          {activeFileTab === 'gameinfo' && (
            <button
              id="btn-save-raw-gameinfo"
              className="btn btn-sm btn-primary"
              disabled={busy}
              onClick={() => onSaveRawGameinfo(rawGameinfo)}
            >
              <Save size={13} /> Save Direct Edits
            </button>
          )}
        </div>

        <div className="mono" style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>
          {activeFileTab === 'gameinfo' ? disk.gameinfoPath : disk.autoexecPath}
        </div>

        <textarea
          className="textarea mono"
          rows={14}
          readOnly={activeFileTab === 'autoexec'}
          value={activeFileTab === 'gameinfo' ? rawGameinfo : rawAutoexec}
          onChange={(e) => {
            if (activeFileTab === 'gameinfo') setRawGameinfo(e.target.value)
          }}
          style={{ width: '100%', fontSize: 12, lineHeight: 1.55, resize: 'vertical' }}
        />
      </section>

      {/* Personal Hacking / Modification Map */}
      <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Code2 size={16} style={{ color: 'hsl(var(--primary))' }} />
          <h2 style={{ fontSize: 16 }}>Personal Customization Map (Where to Edit Code)</h2>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 10,
            fontSize: 12.5,
          }}
        >
          <div style={{ padding: 10, background: 'hsl(var(--bg))', borderRadius: 6, border: '1px solid hsl(var(--border))' }}>
            <div className="mono" style={{ color: 'hsl(var(--primary))', fontWeight: 600 }}>
              server/modEngine.ts
            </div>
            <div style={{ color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
              VPK staging, <code className="mono">pakNN_dir.vpk</code> numbering,{' '}
              <code className="mono">gameinfo.gi</code> SearchPaths parser, and Steam path discovery.
            </div>
          </div>
          <div style={{ padding: 10, background: 'hsl(var(--bg))', borderRadius: 6, border: '1px solid hsl(var(--border))' }}>
            <div className="mono" style={{ color: 'hsl(var(--primary))', fontWeight: 600 }}>
              server/catalog.ts
            </div>
            <div style={{ color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
              Upstream <code className="mono">api.deadlockmods.app</code> feed client, cache TTL, and custom mod sources.
            </div>
          </div>
          <div style={{ padding: 10, background: 'hsl(var(--bg))', borderRadius: 6, border: '1px solid hsl(var(--border))' }}>
            <div className="mono" style={{ color: 'hsl(var(--primary))', fontWeight: 600 }}>
              src/themes.ts & src/index.css
            </div>
            <div style={{ color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
              Zero-Tailwind CSS variable tokens, typography, layout dimensions, and custom theme presets.
            </div>
          </div>
          <div style={{ padding: 10, background: 'hsl(var(--bg))', borderRadius: 6, border: '1px solid hsl(var(--border))' }}>
            <div className="mono" style={{ color: 'hsl(var(--primary))', fontWeight: 600 }}>
              data/state.json
            </div>
            <div style={{ color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
              Human-readable JSON state (profiles, load order, crosshair, paths) — no external database needed.
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
