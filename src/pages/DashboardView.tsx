import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  Heart,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { formatCompactNumber } from '../constants'
import type { CatalogMod, DiskStatus, NavSection, ShellState } from '../types'

interface DashboardViewProps {
  state: ShellState
  disk: DiskStatus
  catalog: CatalogMod[]
  catalogSource: 'live' | 'cache' | 'fallback'
  installingId: string | null
  onNavigate: (nav: NavSection, heroFilter?: string) => void
  onSelectMod: (mod: CatalogMod) => void
  onQuickInstall: (mod: CatalogMod) => void
}

export function DashboardView({
  state,
  disk,
  catalog,
  catalogSource,
  installingId,
  onNavigate,
  onSelectMod,
  onQuickInstall,
}: DashboardViewProps) {
  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]

  const sortedTrending = [...catalog].sort(
    (a, b) => b.downloadCount - a.downloadCount || b.likes - a.likes,
  )
  const featured = sortedTrending[0]
  const trendingList = sortedTrending.slice(1, 9)

  const isModInstalled = (m: CatalogMod) =>
    state.installedMods.some(
      (inst) => inst.id === m.id || (m.remoteId && inst.remoteId === m.remoteId),
    )

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Personal Deadlock Mod Shell — discover mods, inspect local VPK load order, and patch{' '}
            <code className="mono">gameinfo.gi</code> cleanly.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            id="btn-dash-open-library"
            className="btn"
            onClick={() => onNavigate('library')}
          >
            <Layers size={14} /> Manage Load Order
          </button>
          <button
            id="btn-dash-browse-store"
            className="btn btn-primary"
            onClick={() => onNavigate('store')}
          >
            <span>Browse Store</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {disk.conflicts.length > 0 && (
        <div className="banner-notice">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={16} style={{ color: 'hsl(var(--warning))', flexShrink: 0 }} />
            <span>{disk.conflicts[0]}</span>
          </div>
          <button className="btn btn-sm" onClick={() => onNavigate('skins')}>
            Resolve in Hero Skins
          </button>
        </div>
      )}

      {featured && (
        <section
          className="featured-hero"
          style={{
            backgroundImage: `url(${featured.images[0] || '/assets/crosshair-stage.jpg'})`,
          }}
        >
          <div className="featured-hero-content">
            <div className="eyebrow">
              Featured Community Highlight · {featured.hero || featured.category}
            </div>
            <h2 style={{ fontSize: 28 }}>{featured.name}</h2>
            <p
              style={{
                color: 'hsl(var(--fg-muted))',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {featured.description || `Created by ${featured.author}`}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
              <button
                id="btn-featured-view"
                className="btn btn-primary"
                onClick={() => onSelectMod(featured)}
              >
                <span>Inspect & Install</span>
              </button>
              <span className="mono" style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                by {featured.author} · {formatCompactNumber(featured.downloadCount)} downloads
              </span>
            </div>
          </div>
        </section>
      )}

      <section className="stat-strip">
        <div className="stat-tile">
          <div className="stat-label">
            <span>Installed Library</span>
            <Layers size={14} />
          </div>
          <div className="stat-value">{state.installedMods.length}</div>
          <div className="stat-meta">
            {activeProfile?.enabledModIds.length ?? 0} enabled in "{activeProfile?.name}"
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <span>Deployed Addons</span>
            <Sparkles size={14} />
          </div>
          <div className="stat-value">{disk.deployedPaks.length}</div>
          <div className="stat-meta">
            {disk.deployedPaks.length > 0
              ? `${disk.deployedPaks[0].pakFile} .. ${disk.deployedPaks[disk.deployedPaks.length - 1].pakFile}`
              : 'citadel/addons empty'}
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <span>SearchPaths State</span>
            <ShieldCheck size={14} />
          </div>
          <div
            className="stat-value"
            style={{
              color:
                disk.gameinfoMode === 'modded'
                  ? 'hsl(var(--success))'
                  : 'hsl(var(--fg))',
              textTransform: 'capitalize',
            }}
          >
            {disk.gameinfoMode}
          </div>
          <div className="stat-meta">
            {disk.backupExists ? 'gameinfo.gi.bak ready' : 'Auto-backup on first patch'}
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <span>Catalog Feed</span>
            <Download size={14} />
          </div>
          <div className="stat-value">{catalog.length}</div>
          <div className="stat-meta">
            Source: {catalogSource === 'live' ? 'deadlockmods.app API' : catalogSource}
          </div>
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2 style={{ fontSize: 18 }}>Trending Mods & Hero Skins</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('store')}>
            View all {catalog.length} mods <ArrowRight size={13} />
          </button>
        </div>

        <div className="mod-grid">
          {trendingList.map((mod) => {
            const installed = isModInstalled(mod)
            const busy = installingId === mod.id
            return (
              <article key={mod.id} className="mod-card">
                <div className="mod-thumb" onClick={() => onSelectMod(mod)}>
                  {mod.images[0] ? (
                    <img src={mod.images[0]} alt={mod.name} loading="lazy" />
                  ) : (
                    <div className="mod-thumb-fallback">
                      <span>{mod.hero || mod.category}</span>
                      <span style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                        VPK Addon
                      </span>
                    </div>
                  )}
                  <div className="mod-thumb-badges">
                    <span className="tag-chip">{mod.hero || mod.category}</span>
                    {installed && <span className="tag-chip installed">Installed</span>}
                  </div>
                </div>

                <div className="mod-body">
                  <div>
                    <div className="mod-title" onClick={() => onSelectMod(mod)}>
                      {mod.name}
                    </div>
                    <div className="mod-author">By {mod.author}</div>
                  </div>
                  <p className="mod-desc">
                    {mod.description || 'Community VPK package for Valve Deadlock.'}
                  </p>
                  <div className="mod-footer">
                    <div className="mod-metrics">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Download size={12} /> {formatCompactNumber(mod.downloadCount)}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Heart size={12} /> {formatCompactNumber(mod.likes)}
                      </span>
                    </div>
                    <button
                      className={`btn btn-sm ${installed ? '' : 'btn-primary'}`}
                      disabled={busy}
                      onClick={() =>
                        installed ? onSelectMod(mod) : onQuickInstall(mod)
                      }
                    >
                      {installed ? (
                        <>
                          <Check size={12} /> Installed
                        </>
                      ) : busy ? (
                        'Staging...'
                      ) : (
                        <>
                          <Download size={12} /> Install
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
