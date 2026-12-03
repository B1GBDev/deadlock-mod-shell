import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Check,
  Download,
  Flame,
  Heart,
  Layers,
  Newspaper,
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
  DispatchPayload,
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
  dispatch: DispatchPayload | null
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
  dispatch,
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

  const latestPatch = dispatch?.patchNotes[0]
  const topProBans = dispatch?.topProBans.slice(0, 4) ?? []
  const topPicks = dispatch?.topPicks.slice(0, 4) ?? []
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
      {/* 1950s Cursed Apple Art-Deco Masthead Banner */}
      <section
        className="deco-banner"
        style={{ backgroundImage: 'url(/assets/cursed-apple-banner.jpg)' }}
      >
        <div className="deco-banner-inner">
          <div style={{ maxWidth: 650, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="eyebrow">
              THE CURSED APPLE · AMBER HAND & SAPPHIRE FLAME COMMAND LEDGER
            </div>
            <h1
              className="editorial-serif"
              style={{ fontSize: 32, fontWeight: 700, lineHeight: 1.12 }}
            >
              New York Harbor Mod & Telemetry Bureau
            </h1>
            {latestPatch ? (
              <div
                onClick={() => onNavigate('dispatch')}
                style={{
                  cursor: 'pointer',
                  fontSize: 13,
                  color: 'hsl(var(--fg) / 0.9)',
                  marginTop: 2,
                }}
              >
                <span className="stamp-badge" style={{ marginRight: 8 }}>
                  LATEST PATCH · {latestPatch.title}
                </span>
                <span>{latestPatch.summary.slice(0, 125)}...</span>
              </div>
            ) : (
              <p style={{ color: 'hsl(var(--fg-muted))', fontSize: 13.5 }}>
                Unified 1950s Deadlock companion — live match tracking, pro picks & bans, official
                patch dispatches, and local <code className="mono">citadel/addons</code> VPK
                control.
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              id="btn-hero-dispatch"
              className="btn"
              onClick={() => onNavigate('dispatch')}
            >
              <Newspaper size={14} /> Patch & News Wire
            </button>
            <button
              id="btn-hero-tracker"
              className="btn btn-primary"
              onClick={() => onNavigate('player')}
            >
              <UserSearch size={14} /> Player Dossier
            </button>
          </div>
        </div>
      </section>

      {disk.conflicts.length > 0 && (
        <div className="banner-notice">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={16} style={{ color: 'hsl(var(--warning))', flexShrink: 0 }} />
            <span>{disk.conflicts[0]}</span>
          </div>
          <button className="btn btn-sm" onClick={() => onNavigate('skins')}>
            Resolve in Wardrobe
          </button>
        </div>
      )}

      {/* Row 1: Pinned Player Dossier + Active Mod Loadout */}
      <div className="command-split">
        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Pin size={15} style={{ color: 'hsl(var(--primary))' }} />
              <h2 style={{ fontSize: 16 }}>
                {state.pinnedAccount
                  ? `Pinned Agent: ${state.pinnedAccount.personaName}`
                  : previewAccount
                    ? `Watchlist Dossier: ${previewAccount.personaName}`
                    : 'Personal Match Dossier'}
              </h2>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('player')}>
              {state.pinnedAccount ? 'Full Ledger →' : 'Pin Steam ID →'}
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
                      style={{ width: 40, height: 40, borderRadius: 4, border: '1px solid hsl(var(--border))' }}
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
                        borderRadius: 2,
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
                        <img src={m.heroIcon} alt="" style={{ width: 22, height: 22, borderRadius: 3 }} />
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
              Search your Steam name or Account ID in <strong>Player Dossier</strong> and click{' '}
              <em>Pin as My Account</em>.
            </div>
          )}
        </section>

        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={15} style={{ color: 'hsl(var(--primary))' }} />
              <h2 style={{ fontSize: 16 }}>Citadel Addon Vault · {activeProfile?.name}</h2>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('library')}>
              Load Order →
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div style={{ padding: 10, borderRadius: 4, background: 'hsl(var(--bg))', border: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>Deployed VPKs</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-display)', marginTop: 2 }}>
                {disk.deployedPaks.length}
              </div>
            </div>
            <div style={{ padding: 10, borderRadius: 4, background: 'hsl(var(--bg))', border: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>gameinfo.gi</div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                  marginTop: 2,
                  textTransform: 'uppercase',
                  color: disk.gameinfoMode === 'modded' ? 'hsl(var(--success))' : 'hsl(var(--fg))',
                }}
              >
                {disk.gameinfoMode}
              </div>
            </div>
            <div style={{ padding: 10, borderRadius: 4, background: 'hsl(var(--bg))', border: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>Vault Target</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 5 }}>
                {disk.isSandbox ? 'Sandbox' : 'Steam Live'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 4 }}>
            {disk.deployedPaks.slice(0, 3).map((pak) => (
              <div
                key={pak.pakFile}
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {pak.modName || 'Unmanaged Addon'}
                </span>
                <span className="mono" style={{ color: 'hsl(var(--primary))', fontSize: 11.5 }}>
                  {pak.pakFile}
                </span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
            <ShieldCheck size={14} style={{ color: 'hsl(var(--success))' }} />
            <span>
              {disk.backupExists ? 'gameinfo.gi.bak verified on disk' : 'Auto-backup active'}
            </span>
          </div>
        </section>
      </div>

      {/* Row 2: Top Pro Bans + Top Meta Picks */}
      {(topProBans.length > 0 || topPicks.length > 0) && (
        <div className="command-split">
          <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Ban size={15} style={{ color: 'hsl(var(--danger))' }} />
                <h2 style={{ fontSize: 16 }}>Top Pro & Eternus Bans</h2>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('dispatch')}>
                Full Wire →
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              {topProBans.map((b) => (
                <button
                  key={b.heroId}
                  className="surface"
                  onClick={() => onOpenHeroDossier(b.heroId)}
                  style={{
                    padding: '9px 11px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: 'hsl(var(--bg))',
                  }}
                >
                  {b.iconUrl && (
                    <img src={b.iconUrl} alt="" style={{ width: 28, height: 28, borderRadius: 3 }} />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{b.heroName}</div>
                    <div className="mono" style={{ fontSize: 11, color: 'hsl(var(--danger))' }}>
                      {b.proBanRate}% Pro Ban
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Flame size={15} style={{ color: 'hsl(var(--primary))' }} />
                <h2 style={{ fontSize: 16 }}>Most Contested Picks</h2>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('dispatch')}>
                Patch Notes →
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              {topPicks.map((p) => (
                <button
                  key={p.heroId}
                  className="surface"
                  onClick={() => onOpenHeroDossier(p.heroId)}
                  style={{
                    padding: '9px 11px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: 'hsl(var(--bg))',
                  }}
                >
                  {p.iconUrl && (
                    <img src={p.iconUrl} alt="" style={{ width: 28, height: 28, borderRadius: 3 }} />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{p.heroName}</div>
                    <div className="mono" style={{ fontSize: 11, color: 'hsl(var(--primary))' }}>
                      {p.proPickRate}% Pick · {p.winRate}% WR
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* S+ Winrate Leaders */}
      {topMetaHeroes.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 17 }}>S+ Winrate Leaders (Click for Builds, Counters & Skins)</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('heroes')}>
              All 44 Heroes <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 10 }}>
            {topMetaHeroes.map((h) => (
              <button
                key={h.heroId}
                className="surface"
                onClick={() => onOpenHeroDossier(h.heroId)}
                style={{
                  padding: '11px 13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {h.iconUrl && (
                  <img src={h.iconUrl} alt={h.name} style={{ width: 34, height: 34, borderRadius: 4 }} />
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 14 }}>{h.name}</strong>
                    <span className="tier-badge tier-Splus">{h.tier}</span>
                  </div>
                  <div className="mono" style={{ fontSize: 11.5, color: 'hsl(var(--success))', marginTop: 2 }}>
                    {h.winRate}% WR · {h.pickRate}% PR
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
          <h2 style={{ fontSize: 17 }}>Popular in the Mods Bazaar</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('store')}>
            Enter Bazaar <ArrowRight size={13} />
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
