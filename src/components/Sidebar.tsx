import {
  Clock,
  Compass,
  Crosshair,
  Flame,
  FolderCog,
  HardDrive,
  Layers,
  LayoutDashboard,
  Newspaper,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingBag,
  Trophy,
  UserCheck,
  UserSearch,
} from 'lucide-react'
import type { DiskStatus, NavSection, ShellState } from '../types'

interface SidebarProps {
  activeNav: NavSection
  onSelectNav: (nav: NavSection) => void
  collapsed: boolean
  onToggleCollapse: () => void
  state: ShellState
  disk: DiskStatus
}

export function Sidebar({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  state,
  disk,
}: SidebarProps) {
  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  const enabledCount = activeProfile?.enabledModIds.length ?? 0

  return (
    <aside className="sidebar" id="app-sidebar">
      <div className="brand-row">
        <div className="brand-mark">
          <div className="brand-sigil" title="The Cursed Apple Shell">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2L20 7V17L12 22L4 17V7L12 2Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          {!collapsed && (
            <div className="hide-compact" style={{ minWidth: 0 }}>
              <div className="brand-title" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Cursed Apple
              </div>
              <div className="brand-subtitle">NYC · EST. 1949</div>
            </div>
          )}
        </div>
        <button
          id="btn-collapse-sidebar"
          className="icon-btn hide-compact"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      <div className="nav-group">
        {!collapsed && <div className="nav-group-label hide-compact">Cursed Apple Bureau</div>}
        <button
          id="nav-dashboard"
          className={`nav-btn ${activeNav === 'dashboard' ? 'active' : ''}`}
          onClick={() => onSelectNav('dashboard')}
          title="Command Center"
        >
          <LayoutDashboard size={17} />
          {!collapsed && <span className="hide-compact">Command Center</span>}
        </button>
        <button
          id="nav-dispatch"
          className={`nav-btn ${activeNav === 'dispatch' ? 'active' : ''}`}
          onClick={() => onSelectNav('dispatch')}
          title="News, Patch Notes, Top Picks & Pro Bans"
        >
          <Newspaper size={17} />
          {!collapsed && <span className="hide-compact">News & Patch Wire</span>}
        </button>
        <button
          id="nav-timers"
          className={`nav-btn ${activeNav === 'timers' ? 'active' : ''}`}
          onClick={() => onSelectNav('timers')}
          title="Match Timings & Live Clock"
        >
          <Clock size={17} />
          {!collapsed && <span className="hide-compact">Ritual Timings</span>}
        </button>
      </div>

      <div className="nav-group">
        {!collapsed && <div className="nav-group-label hide-compact">Tracklock Telemetry</div>}
        <button
          id="nav-player"
          className={`nav-btn ${activeNav === 'player' ? 'active' : ''}`}
          onClick={() => onSelectNav('player')}
          title="Player Tracker & Watchlist"
        >
          <UserSearch size={17} />
          {!collapsed && (
            <>
              <span className="hide-compact">Player Dossier</span>
              {state.pinnedAccount && (
                <span className="nav-badge hide-compact">Pinned</span>
              )}
            </>
          )}
        </button>
        <button
          id="nav-heroes"
          className={`nav-btn ${activeNav === 'heroes' ? 'active' : ''}`}
          onClick={() => onSelectNav('heroes')}
          title="Hero Hub, Builds & Tier List"
        >
          <Flame size={17} />
          {!collapsed && <span className="hide-compact">Hero Hub & Tiers</span>}
        </button>
        <button
          id="nav-items"
          className={`nav-btn ${activeNav === 'items' ? 'active' : ''}`}
          onClick={() => onSelectNav('items')}
          title="Shop Item Winrates"
        >
          <ShoppingBag size={17} />
          {!collapsed && <span className="hide-compact">Curio Shop Meta</span>}
        </button>
        <button
          id="nav-leaderboards"
          className={`nav-btn ${activeNav === 'leaderboards' ? 'active' : ''}`}
          onClick={() => onSelectNav('leaderboards')}
          title="Leaderboards & Rank Distribution"
        >
          <Trophy size={17} />
          {!collapsed && <span className="hide-compact">Leaderboards</span>}
        </button>
      </div>

      <div className="nav-group">
        {!collapsed && <div className="nav-group-label hide-compact">Citadel Addons</div>}
        <button
          id="nav-library"
          className={`nav-btn ${activeNav === 'library' ? 'active' : ''}`}
          onClick={() => onSelectNav('library')}
          title="Mods Library"
        >
          <Layers size={17} />
          {!collapsed && (
            <>
              <span className="hide-compact">Mods Library</span>
              <span className="nav-badge hide-compact">
                {enabledCount}/{state.installedMods.length}
              </span>
            </>
          )}
        </button>
        <button
          id="nav-store"
          className={`nav-btn ${activeNav === 'store' ? 'active' : ''}`}
          onClick={() => onSelectNav('store')}
          title="Mods Store"
        >
          <Compass size={17} />
          {!collapsed && <span className="hide-compact">Mods Bazaar</span>}
        </button>
      </div>

      <div className="nav-group">
        {!collapsed && <div className="nav-group-label hide-compact">Workshop</div>}
        <button
          id="nav-skins"
          className={`nav-btn ${activeNav === 'skins' ? 'active' : ''}`}
          onClick={() => onSelectNav('skins')}
          title="Hero Skins"
        >
          <UserCheck size={17} />
          {!collapsed && <span className="hide-compact">Hero Wardrobe</span>}
        </button>
        <button
          id="nav-crosshairs"
          className={`nav-btn ${activeNav === 'crosshairs' ? 'active' : ''}`}
          onClick={() => onSelectNav('crosshairs')}
          title="Crosshair Studio"
        >
          <Crosshair size={17} />
          {!collapsed && <span className="hide-compact">Reticle Sight</span>}
        </button>
        <button
          id="nav-themes"
          className={`nav-btn ${activeNav === 'themes' ? 'active' : ''}`}
          onClick={() => onSelectNav('themes')}
          title="Themes & Builder"
        >
          <Palette size={17} />
          {!collapsed && <span className="hide-compact">Print & Themes</span>}
        </button>
        <button
          id="nav-settings"
          className={`nav-btn ${activeNav === 'settings' ? 'active' : ''}`}
          onClick={() => onSelectNav('settings')}
          title="Settings & Files"
        >
          <FolderCog size={17} />
          {!collapsed && <span className="hide-compact">Files & gameinfo</span>}
        </button>
      </div>

      {!collapsed && (
        <div className="sidebar-footer hide-compact">
          <div className="disk-mini-card">
            <div className="disk-mini-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <HardDrive size={13} />
                {disk.isSandbox ? 'Sandbox Vault' : 'Steam Vault'}
              </span>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  color:
                    disk.gameinfoMode === 'modded'
                      ? 'hsl(var(--success))'
                      : 'hsl(var(--fg-muted))',
                }}
              >
                {disk.gameinfoMode.toUpperCase()}
              </span>
            </div>
            <div className="disk-mini-row" style={{ color: 'hsl(var(--fg-muted))' }}>
              <span>Deployed VPKs</span>
              <span className="mono">{disk.deployedPaks.length}</span>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
