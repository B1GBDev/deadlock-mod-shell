import { useState } from 'react'
import { Play, Radio, RefreshCw, ShieldOff } from 'lucide-react'
import type { DiskStatus, ShellState, UpstreamTelemetry } from '../types'

interface TopBarProps {
  state: ShellState
  disk: DiskStatus
  telemetry: UpstreamTelemetry | null
  busy: boolean
  onActivateProfile: (id: string) => void
  onSyncAddons: () => void
  onLaunchVanilla: () => void
  onLaunchModded: () => void
  onRefreshTelemetry: () => void
}

export function TopBar({
  state,
  disk,
  telemetry,
  busy,
  onActivateProfile,
  onSyncAddons,
  onLaunchVanilla,
  onLaunchModded,
  onRefreshTelemetry,
}: TopBarProps) {
  const [showWire, setShowWire] = useState(false)
  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  const enabledCount = activeProfile?.enabledModIds.length ?? 0

  const onlineCount = telemetry?.feeds.filter((f) => f.ok).length ?? 0
  const totalFeeds = telemetry?.feeds.length ?? 3

  return (
    <header className="topbar" id="app-topbar" style={{ position: 'relative' }}>
      <div className="topbar-left">
        <label
          htmlFor="profile-switcher"
          className="mono"
          style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))', textTransform: 'uppercase' }}
        >
          Loadout
        </label>
        <select
          id="profile-switcher"
          className="select"
          value={state.activeProfileId}
          disabled={busy}
          onChange={(e) => onActivateProfile(e.target.value)}
          style={{ minWidth: 165, fontWeight: 600 }}
        >
          {state.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.enabledModIds.length})
            </option>
          ))}
        </select>

        <div
          className="status-chip"
          title={`gameinfo.gi SearchPaths state at ${disk.gameinfoPath}`}
        >
          <span className={`status-dot ${disk.gameinfoMode}`} />
          <span className="mono" style={{ fontSize: 11.5 }}>
            {disk.gameinfoMode === 'modded'
              ? `CITADEL: MODDED (${disk.deployedPaks.length} VPK)`
              : disk.gameinfoMode === 'vanilla'
                ? 'CITADEL: VANILLA'
                : 'CITADEL: MISSING'}
          </span>
        </div>

        <button
          id="btn-wire-status"
          className="status-chip"
          style={{ cursor: 'pointer' }}
          onClick={() => setShowWire((v) => !v)}
          title="Inspect live public API connections"
        >
          <Radio
            size={13}
            style={{
              color:
                onlineCount === totalFeeds
                  ? 'hsl(var(--success))'
                  : 'hsl(var(--warning))',
            }}
          />
          <span className="mono" style={{ fontSize: 11.5 }}>
            WIRE: {telemetry ? `${onlineCount}/${totalFeeds} APIs LIVE` : 'CHECKING...'}
          </span>
        </button>
      </div>

      <div className="topbar-right">
        <button
          id="btn-sync-addons"
          className="btn"
          disabled={busy}
          onClick={onSyncAddons}
          title="Re-sync pakNN_dir.vpk files to game/citadel/addons"
        >
          <RefreshCw size={14} />
          <span>Sync VPKs</span>
        </button>

        <button
          id="btn-launch-vanilla"
          className="btn"
          disabled={busy}
          onClick={onLaunchVanilla}
        >
          <ShieldOff size={14} />
          <span>Vanilla</span>
        </button>

        <button
          id="btn-launch-modded"
          className="btn btn-primary"
          disabled={busy}
          onClick={onLaunchModded}
        >
          <Play size={14} fill="currentColor" />
          <span>Launch Modded · {enabledCount}</span>
        </button>
      </div>

      {showWire && telemetry && (
        <div className="wire-popover">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong className="mono" style={{ fontSize: 12, textTransform: 'uppercase' }}>
              Live Public API Telegraph Wire
            </strong>
            <button className="btn btn-sm" onClick={onRefreshTelemetry}>
              Re-test
            </button>
          </div>
          {telemetry.feeds.map((f) => (
            <div
              key={f.host}
              style={{
                paddingTop: 7,
                borderTop: '1px solid hsl(var(--border))',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 12,
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{f.name}</div>
                <div className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                  {f.host} · {f.detail}
                </div>
              </div>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  color: f.ok ? 'hsl(var(--success))' : 'hsl(var(--danger))',
                }}
              >
                {f.ok ? `${f.latencyMs}ms` : 'ERR'}
              </span>
            </div>
          ))}
        </div>
      )}
    </header>
  )
}
