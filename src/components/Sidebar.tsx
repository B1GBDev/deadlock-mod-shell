import {
  Compass,
  Crosshair,
  FolderCog,
  HardDrive,
  Layers,
  LayoutDashboard,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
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
          <div className="brand-sigil" title="Deadlock Mod Shell">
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
              <div className="brand-title">Deadlock Shell</div>
              <div className="brand-subtitle">personal v1.0</div>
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
        {!collapsed && <div className="nav-group-label hide-compact">General</div>}
        <button
          id="nav-dashboard"
          className={`nav-btn ${activeNav === 'dashboard' ? 'active' : ''}`}
          onClick={() => onSelectNav('dashboard')}
          title="Dashboard"
        >
          <LayoutDashboard size={17} />
          {!collapsed && <span className="hide-compact">Dashboard</span>}
        </button>
        <button
          id="nav-settings"
          className={`nav-btn ${activeNav === 'settings' ? 'active' : ''}`}
          onClick={() => onSelectNav('settings')}
          title="Settings & Paths"
        >
          <FolderCog size={17} />
          {!collapsed && <span className="hide-compact">Settings & Files</span>}
        </button>
      </div>

      <div className="nav-group">
        {!collapsed && <div className="nav-group-label hide-compact">Mods</div>}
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
          {!collapsed && <span className="hide-compact">Mods Store</span>}
        </button>
      </div>

      <div className="nav-group">
        {!collapsed && <div className="nav-group-label hide-compact">Customization</div>}
        <button
          id="nav-skins"
          className={`nav-btn ${activeNav === 'skins' ? 'active' : ''}`}
          onClick={() => onSelectNav('skins')}
          title="Hero Skins"
        >
          <UserCheck size={17} />
          {!collapsed && <span className="hide-compact">Hero Skins</span>}
        </button>
        <button
          id="nav-crosshairs"
          className={`nav-btn ${activeNav === 'crosshairs' ? 'active' : ''}`}
          onClick={() => onSelectNav('crosshairs')}
          title="Crosshair Studio"
        >
          <Crosshair size={17} />
          {!collapsed && <span className="hide-compact">Crosshairs</span>}
        </button>
        <button
          id="nav-themes"
          className={`nav-btn ${activeNav === 'themes' ? 'active' : ''}`}
          onClick={() => onSelectNav('themes')}
          title="Themes & Builder"
        >
          <Palette size={17} />
          {!collapsed && <span className="hide-compact">Themes</span>}
        </button>
      </div>

      {!collapsed && (
        <div className="sidebar-footer hide-compact">
          <div className="disk-mini-card">
            <div className="disk-mini-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <HardDrive size={13} />
                {disk.isSandbox ? 'Sandbox Folder' : 'Steam Folder'}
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
            <div
              className="mono"
              style={{
                fontSize: 10.5,
                color: 'hsl(var(--fg-muted))',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={disk.citadelPath}
            >
              {disk.citadelPath}
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
