import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  Flame,
  Heart,
  Layers,
  Pin,
  ShieldCheck,
  Trophy,
  UserSearch,
} from 'lucide-react'
import { api } from '../api'
import { formatCompactNumber } from '../constants'
import type {
  CatalogMod,
  DiskStatus,
  HeroMetaRow,
  NavSection,
  PlayerProfileSummary,
  ShellState,
} from '../types'

interface DashboardViewProps {
  state: ShellState
  disk: DiskStatus
  catalog: CatalogMod[]
  heroMeta: HeroMetaRow[]
  installingId: string | null
  onNavigate: (nav: NavSection, heroFilter?: string) => void
  onOpenHeroDossier: (heroId: number) => void
  onSelectMod: (mod: CatalogMod) => void
  onQuickInstall: (mod: CatalogMod) => void
}

export function DashboardView({
  state,
  disk,
  catalog,
  heroMeta,
  installingId,
  onNavigate,
  onOpenHeroDossier,
  onSelectMod,
  onQuickInstall,
}: DashboardViewProps) {
  const [pinnedSummary, setPinnedSummary] = useState<PlayerProfileSummary | null>(null)
  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]

  const previewAccount = state.pinnedAccount ?? state.watchlist[0] ?? null

  useEffect(() => {
    if (!previewAccount?.accountId) {
      setPinnedSummary(null)
      return
    }
    let cancelled = false
    api
      .getPlayerProfile(previewAccount.accountId)
      .then((res) => {
        if (!cancelled) setPinnedSummary(res.profile)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [previewAccount?.accountId])

  const topMetaHeroes = heroMeta.slice(0, 6)
  const trendingMods = [...catalog]
    .sort((a, b) => b.downloadCount - a.downloadCount || b.likes - a.likes)
    .slice(0, 6)

  const isModInstalled = (m: CatalogMod) =>
    state.installedMods.some(
      (inst) => inst.id === m.id || (m.remoteId && inst.remoteId === m.remoteId),
    )

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Deadlock Command Center</h1>
          <p className="page-subtitle">
            Unified personal shell — your Tracklock match performance, patch meta tier list, and
            local <code className="mono">citadel/addons</code> VPK loadout in one workspace.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => onNavigate('timers')}>
            Match Timers
          </button>
          <button className="btn" onClick={() => onNavigate('heroes')}>
            Hero Tier List
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('player')}>
            <UserSearch size={14} /> Player Tracker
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

      {/* Split Command Strip: Left = Personal Tracklock Snapshot, Right = Active Mod Loadout */}
      <div className="command-split">
        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Pin size={15} style={{ color: 'hsl(var(--primary))' }} />
              <h2 style={{ fontSize: 16 }}>
                {state.pinnedAccount
                  ? `Pinned Profile: ${state.pinnedAccount.personaName}`
                  : previewAccount
                    ? `Watchlist Preview: ${previewAccount.personaName}`
                    : 'Personal Match Tracker'}
              </h2>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('player')}>
              {state.pinnedAccount ? 'Full History →' : 'Pin Your Steam ID →'}
            </button>
          </div>

          {pinnedSummary ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {pinnedSummary.avatarUrl && (
                    <img
                      src={pinnedSummary.avatarUrl}
                      alt=""
                      style={{ width: 40, height: 40, borderRadius: 8 }}
                    />
                  )}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <strong>{pinnedSummary.personaName}</strong>
                      <span className="tag-chip installed">
                        <Trophy size={11} style={{ marginRight: 3 }} />
                        {pinnedSummary.estimatedRank}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                      {pinnedSummary.recentWinRate}% WR · {pinnedSummary.avgKda} KDA ·{' '}
                      {pinnedSummary.avgSoulsPerMin} Souls/m
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 4 }}>
                  {pinnedSummary.recentMatches.slice(0, 6).map((m) => (
                    <span
                      key={m.matchId}
                      title={`${m.heroName}: ${m.kills}/${m.deaths}/${m.assists}`}
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 4,
                        fontSize: 10.5,
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        display: 'grid',
                        placeItems: 'center',
                        background: m.won
                          ? 'hsl(var(--success) / 0.18)'
                          : 'hsl(var(--danger) / 0.18)',
                        color: m.won ? 'hsl(var(--success))' : 'hsl(var(--danger))',
                      }}
                    >
                      {m.won ? 'W' : 'L'}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6, borderTop: '1px solid hsl(var(--border))' }}>
                {pinnedSummary.recentMatches.slice(0, 3).map((m) => (
                  <div
                    key={m.matchId}
                    onClick={() => onOpenHeroDossier(m.heroId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12.5,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {m.heroIcon && (
                        <img src={m.heroIcon} alt="" style={{ width: 22, height: 22, borderRadius: 4 }} />
                      )}
                      <span style={{ fontWeight: 500 }}>{m.heroName}</span>
                      <span
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: m.won ? 'hsl(var(--success))' : 'hsl(var(--danger))',
                        }}
                      >
                        {m.won ? 'WIN' : 'LOSS'}
                      </span>
                    </div>
                    <span className="mono" style={{ color: 'hsl(var(--fg-muted))', fontSize: 12 }}>
                      {m.kills}/{m.deaths}/{m.assists} · {m.soulsPerMin}/m
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ fontSize: 13, color: 'hsl(var(--fg-muted))' }}>
              Search your Steam name or Account ID in <strong>Player Tracker</strong> and click{' '}
              <em>Pin as My Account</em> to display your live match feed here automatically.
            </div>
          )}
        </section>

        {/* Right: Active Mod Profile & Disk Health */}
        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={15} style={{ color: 'hsl(var(--primary))' }} />
              <h2 style={{ fontSize: 16 }}>Active Mod Loadout · {activeProfile?.name}</h2>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('library')}>
              Manage Load Order →
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div style={{ padding: 10, borderRadius: 8, background: 'hsl(var(--bg))', border: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>Deployed VPKs</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-display)', marginTop: 2 }}>
                {disk.deployedPaks.length}
              </div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'hsl(var(--bg))', border: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>gameinfo.gi</div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                  marginTop: 2,
                  textTransform: 'capitalize',
                  color: disk.gameinfoMode === 'modded' ? 'hsl(var(--success))' : 'hsl(var(--fg))',
                }}
              >
                {disk.gameinfoMode}
              </div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'hsl(var(--bg))', border: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>Target Mode</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 5 }}>
                {disk.isSandbox ? 'Sandbox' : 'Steam Live'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 4 }}>
            {disk.deployedPaks.slice(0, 3).map((pak) => (
              <div
                key={pak.pakFile}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12.5,
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {pak.modName || 'Unmanaged Addon'}
                </span>
                <span className="mono" style={{ color: 'hsl(var(--primary))', fontSize: 11.5 }}>
                  {pak.pakFile}
                </span>
              </div>
            ))}
            {disk.deployedPaks.length === 0 && (
              <div style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))' }}>
                No VPKs currently deployed in <code className="mono">citadel/addons</code>.
              </div>
            )}
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
            <ShieldCheck size={14} style={{ color: 'hsl(var(--success))' }} />
            <span>
              {disk.backupExists
                ? 'gameinfo.gi.bak verified on disk'
                : 'Auto-backup enabled before patching'}
            </span>
          </div>
        </section>
      </div>

      {/* Live Patch Meta Pulse (Top S+ Heroes) */}
      {topMetaHeroes.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flame size={16} style={{ color: 'hsl(var(--primary))' }} />
              <h2 style={{ fontSize: 18 }}>Current Patch Meta Leaders (Click for Builds & Skins)</h2>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('heroes')}>
              Full Tier List <ArrowRight size={13} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: 12,
            }}
          >
            {topMetaHeroes.map((h) => (
              <button
                key={h.heroId}
                className="surface"
                onClick={() => onOpenHeroDossier(h.heroId)}
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {h.iconUrl && (
                  <img
                    src={h.iconUrl}
                    alt={h.name}
                    style={{ width: 38, height: 38, borderRadius: 8 }}
                  />
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <strong style={{ fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {h.name}
                    </strong>
                    <span className="tier-badge tier-Splus">{h.tier}</span>
                  </div>
                  <div className="mono" style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))', marginTop: 2 }}>
                    <span style={{ color: 'hsl(var(--success))', fontWeight: 600 }}>
                      {h.winRate}% WR
                    </span>{' '}
                    · {h.pickRate}% PR
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Trending Mods Grid */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 18 }}>Trending Mods & Hero Skins</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('store')}>
            Browse Mods Store <ArrowRight size={13} />
          </button>
        </div>

        <div className="mod-grid">
          {trendingMods.map((mod) => {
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
                      onClick={() => (installed ? onSelectMod(mod) : onQuickInstall(mod))}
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
