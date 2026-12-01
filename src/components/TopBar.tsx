import { Play, RefreshCw, ShieldOff } from 'lucide-react'
import type { DiskStatus, ShellState } from '../types'

interface TopBarProps {
  state: ShellState
  disk: DiskStatus
  busy: boolean
  onActivateProfile: (id: string) => void
  onSyncAddons: () => void
  onLaunchVanilla: () => void
  onLaunchModded: () => void
}

export function TopBar({
  state,
  disk,
  busy,
  onActivateProfile,
  onSyncAddons,
  onLaunchVanilla,
  onLaunchModded,
}: TopBarProps) {
  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  const enabledCount = activeProfile?.enabledModIds.length ?? 0

  return (
    <header className="topbar" id="app-topbar">
      <div className="topbar-left">
        <label
          htmlFor="profile-switcher"
          style={{ fontSize: 12, color: 'hsl(var(--fg-muted))', fontWeight: 500 }}
        >
          Profile
        </label>
        <select
          id="profile-switcher"
          className="select"
          value={state.activeProfileId}
          disabled={busy}
          onChange={(e) => onActivateProfile(e.target.value)}
          style={{ minWidth: 175, fontWeight: 600 }}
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
          <span>
            {disk.gameinfoMode === 'modded'
              ? `gameinfo.gi: Modded (${disk.deployedPaks.length} pak${disk.deployedPaks.length === 1 ? '' : 's'})`
              : disk.gameinfoMode === 'vanilla'
                ? 'gameinfo.gi: Vanilla'
                : 'gameinfo.gi: Missing'}
          </span>
        </div>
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
          <span>Sync Addons</span>
        </button>

        <button
          id="btn-launch-vanilla"
          className="btn"
          disabled={busy}
          onClick={onLaunchVanilla}
          title="Strip citadel/addons from gameinfo.gi and launch clean Deadlock"
        >
          <ShieldOff size={14} />
          <span>Launch Vanilla</span>
        </button>

        <button
          id="btn-launch-modded"
          className="btn btn-primary"
          disabled={busy}
          onClick={onLaunchModded}
          title="Deploy enabled profile VPKs, patch gameinfo.gi SearchPaths, and launch Deadlock"
        >
          <Play size={14} fill="currentColor" />
          <span>Launch Modded · {enabledCount}</span>
        </button>
      </div>
    </header>
  )
}
