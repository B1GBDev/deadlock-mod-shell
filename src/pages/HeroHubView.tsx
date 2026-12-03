import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Check,
  Download,
  RefreshCw,
  Save,
  Search,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react'
import { api } from '../api'
import { formatCompactNumber } from '../constants'
import type {
  CatalogMod,
  HeroDossier,
  HeroMetaRow,
  ShellState,
} from '../types'

interface HeroHubViewProps {
  state: ShellState
  heroMeta: HeroMetaRow[]
  loadingMeta: boolean
  selectedHeroId: number | null
  catalog: CatalogMod[]
  installingId: string | null
  onSelectHeroId: (heroId: number | null) => void
  onRefreshMeta: () => void
  onEquipHeroSkin: (heroName: string, modId: string | null) => void
  onInstallMod: (mod: CatalogMod) => void
  onSaveHeroNote: (
    heroName: string,
    matchupNotes: string,
    customBuildItems: string,
  ) => void
}

function tierClassName(tier: HeroMetaRow['tier']): string {
  if (tier === 'S+') return 'tier-badge tier-Splus'
  if (tier === 'S') return 'tier-badge tier-S'
  return `tier-badge tier-${tier}`
}

export function HeroHubView({
  state,
  heroMeta,
  loadingMeta,
  selectedHeroId,
  catalog,
  installingId,
  onSelectHeroId,
  onRefreshMeta,
  onEquipHeroSkin,
  onInstallMod,
  onSaveHeroNote,
}: HeroHubViewProps) {
  const [query, setQuery] = useState('')
  const [tierFilter, setTierFilter] = useState<string>('ALL')
  const [sortBy, setSortBy] = useState<'winRate' | 'pickRate' | 'kda'>('winRate')

  const [dossier, setDossier] = useState<HeroDossier | null>(null)
  const [loadingDossier, setLoadingDossier] = useState(false)

  const [matchupNotes, setMatchupNotes] = useState('')
  const [customBuildItems, setCustomBuildItems] = useState('')

  useEffect(() => {
    if (!selectedHeroId) {
      setDossier(null)
      return
    }
    let cancelled = false
    setLoadingDossier(true)
    api
      .getHeroDossier(selectedHeroId)
      .then((res) => {
        if (!cancelled) {
          setDossier(res)
          const saved = state.heroNotes[res.hero.name]
          setMatchupNotes(saved?.matchupNotes || '')
          setCustomBuildItems(saved?.customBuildItems || '')
        }
      })
      .catch(() => {
        if (!cancelled) setDossier(null)
      })
      .finally(() => {
        if (!cancelled) setLoadingDossier(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedHeroId, state.heroNotes])

  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]

  const filteredHeroes = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...heroMeta]
      .filter((h) => {
        if (tierFilter !== 'ALL' && h.tier !== tierFilter) return false
        if (q && !h.name.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'pickRate') return b.pickRate - a.pickRate
        if (sortBy === 'kda') {
          const ka = (a.avgKills + a.avgAssists) / Math.max(1, a.avgDeaths)
          const kb = (b.avgKills + b.avgAssists) / Math.max(1, b.avgDeaths)
          return kb - ka
        }
        return b.winRate - a.winRate
      })
  }, [heroMeta, query, tierFilter, sortBy])

  // --- UNIFIED HERO DOSSIER VIEW ---
  if (selectedHeroId) {
    const heroSummary = heroMeta.find((h) => h.heroId === selectedHeroId)
    const heroName = dossier?.hero.name || heroSummary?.name || 'Hero'

    const installedSkins = state.installedMods.filter(
      (m) => m.hero?.toLowerCase() === heroName.toLowerCase(),
    )
    const equippedSkin = installedSkins.find((m) =>
      activeProfile?.enabledModIds.includes(m.id),
    )
    const storeHeroMods = catalog
      .filter((m) => m.hero?.toLowerCase() === heroName.toLowerCase())
      .slice(0, 4)

    return (
      <div className="page-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button className="btn" onClick={() => onSelectHeroId(null)}>
            <ArrowLeft size={14} /> Back to Hero Tier List
          </button>
          <span className="eyebrow">Unified Hero Hub · Stats + Builds + Skins + Notes</span>
        </div>

        {loadingDossier || !dossier ? (
          <div className="surface surface-padded mono" style={{ textAlign: 'center', padding: 48, color: 'hsl(var(--fg-muted))' }}>
            Assembling live {heroName} builds, matchups & skin loadout...
          </div>
        ) : (
          <>
            {/* Hero Banner + Equipped Skin Cross-Link */}
            <section
              className="surface surface-padded"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 18,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {dossier.hero.cardUrl || dossier.hero.iconUrl ? (
                  <img
                    src={dossier.hero.cardUrl || dossier.hero.iconUrl!}
                    alt={heroName}
                    style={{
                      width: 68,
                      height: 68,
                      objectFit: 'cover',
                      borderRadius: 12,
                      border: '1px solid hsl(var(--border))',
                    }}
                  />
                ) : (
                  <div className="hero-avatar" style={{ width: 64, height: 64, fontSize: 20 }}>
                    {heroName.slice(0, 2)}
                  </div>
                )}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <h1 style={{ fontSize: 26 }}>{heroName}</h1>
                    <span className={tierClassName(dossier.hero.tier)}>
                      {dossier.hero.tier} Tier
                    </span>
                  </div>
                  <div
                    className="mono"
                    style={{
                      display: 'flex',
                      gap: 16,
                      fontSize: 12.5,
                      color: 'hsl(var(--fg-muted))',
                      marginTop: 5,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      Win Rate:{' '}
                      <strong style={{ color: 'hsl(var(--success))' }}>
                        {dossier.hero.winRate}%
                      </strong>
                    </span>
                    <span>Pick Rate: {dossier.hero.pickRate}%</span>
                    <span>
                      Avg KDA: {dossier.hero.avgKills} / {dossier.hero.avgDeaths} /{' '}
                      {dossier.hero.avgAssists}
                    </span>
                    <span>Avg Souls: {formatCompactNumber(dossier.hero.avgSouls)}</span>
                  </div>
                </div>
              </div>

              {/* Direct Skin Selector for this Hero */}
              <div
                style={{
                  background: 'hsl(var(--bg))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  padding: '10px 14px',
                  minWidth: 250,
                }}
              >
                <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))', marginBottom: 5 }}>
                  Equipped Local Skin ({activeProfile?.name})
                </div>
                <select
                  className="select"
                  value={equippedSkin?.id || ''}
                  onChange={(e) =>
                    onEquipHeroSkin(heroName, e.target.value ? e.target.value : null)
                  }
                  style={{ width: '100%', fontSize: 12.5 }}
                >
                  <option value="">Default Valve Model</option>
                  {installedSkins.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Personal Scratchpad & Custom Build Notes */}
            <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BookOpen size={16} style={{ color: 'hsl(var(--primary))' }} />
                  <h2 style={{ fontSize: 16 }}>My Personal {heroName} Scratchpad & Custom Build</h2>
                </div>
                <button
                  id="btn-save-hero-notes"
                  className="btn btn-sm btn-primary"
                  onClick={() => onSaveHeroNote(heroName, matchupNotes, customBuildItems)}
                >
                  <Save size={13} /> Save Personal Notes
                </button>
              </div>

              <div className="two-col-grid">
                <div>
                  <label style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                    Core Item Rush / Personal Build Order
                  </label>
                  <input
                    className="input"
                    placeholder="e.g. High-Velocity Mag -> Mystic Burst -> Torment Pulse -> Boundless Spirit"
                    value={customBuildItems}
                    onChange={(e) => setCustomBuildItems(e.target.value)}
                    style={{ width: '100%', marginTop: 5 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                    Lane Matchup & Power-Spike Reminders
                  </label>
                  <input
                    className="input"
                    placeholder="e.g. Play safe pre-3k souls vs Bebop; buy Reactive Barrier early..."
                    value={matchupNotes}
                    onChange={(e) => setMatchupNotes(e.target.value)}
                    style={{ width: '100%', marginTop: 5 }}
                  />
                </div>
              </div>
            </section>

            {/* Top Meta Items by Slot */}
            <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: 17 }}>Highest Winrate Meta Items on {heroName}</h2>
              <div className="dossier-grid">
                {(['weapon', 'vitality', 'spirit'] as const).map((slot) => (
                  <div key={slot} className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={`slot-badge slot-${slot}`}>{slot} Upgrades</span>
                      <span className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                        Win% · Avg Timing
                      </span>
                    </div>
                    {dossier.topItems[slot].map((item) => (
                      <div
                        key={item.itemId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          paddingTop: 6,
                          borderTop: '1px solid hsl(var(--border) / 0.6)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt=""
                              style={{ width: 26, height: 26, borderRadius: 4, background: 'hsl(var(--bg))' }}
                            />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.name}
                            </div>
                            <div className="mono" style={{ fontSize: 10.5, color: 'hsl(var(--fg-muted))' }}>
                              T{item.tier} · {item.cost} souls
                            </div>
                          </div>
                        </div>
                        <div className="mono" style={{ textAlign: 'right', fontSize: 12 }}>
                          <div style={{ color: 'hsl(var(--success))', fontWeight: 600 }}>
                            {item.winRate}%
                          </div>
                          <div style={{ fontSize: 10.5, color: 'hsl(var(--fg-muted))' }}>
                            @{Math.round(item.avgBuyTimeS / 60)}m
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>

            {/* Ability Unlock Order */}
            {dossier.abilityOrder.length > 0 && (
              <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: 16 }}>Most Popular Skill Upgrade Sequence</h2>
                  <span className="mono" style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                    {dossier.abilityOrderWinRate}% WR across {formatCompactNumber(dossier.abilityOrderMatches)} games
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {dossier.abilityOrder.map((ab, idx) => (
                    <div
                      key={`${ab.id}-${idx}`}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 6,
                        background: 'hsl(var(--bg))',
                        border: '1px solid hsl(var(--border))',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                      }}
                    >
                      <span className="mono" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                        {idx + 1}.
                      </span>
                      <span>{ab.name}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Synergies & Counters */}
            <div className="two-col-grid">
              <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Sparkles size={15} style={{ color: 'hsl(var(--success))' }} />
                  <h3 style={{ fontSize: 15 }}>Best Ally Synergies</h3>
                </div>
                {dossier.bestSynergies.map((s) => (
                  <div
                    key={s.heroId}
                    onClick={() => onSelectHeroId(s.heroId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      paddingTop: 6,
                      borderTop: '1px solid hsl(var(--border) / 0.6)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {s.iconUrl && (
                        <img src={s.iconUrl} alt="" style={{ width: 24, height: 24, borderRadius: 4 }} />
                      )}
                      <span style={{ fontWeight: 500 }}>{s.heroName}</span>
                    </div>
                    <span className="mono" style={{ fontSize: 12, color: 'hsl(var(--success))' }}>
                      {s.winRate}% Duo WR
                    </span>
                  </div>
                ))}
              </section>

              <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Swords size={15} style={{ color: 'hsl(var(--danger))' }} />
                  <h3 style={{ fontSize: 15 }}>Toughest Enemy Counters</h3>
                </div>
                {dossier.countersAgainstHero.map((c) => (
                  <div
                    key={c.heroId}
                    onClick={() => onSelectHeroId(c.heroId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      paddingTop: 6,
                      borderTop: '1px solid hsl(var(--border) / 0.6)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {c.iconUrl && (
                        <img src={c.iconUrl} alt="" style={{ width: 24, height: 24, borderRadius: 4 }} />
                      )}
                      <span style={{ fontWeight: 500 }}>{c.heroName}</span>
                    </div>
                    <span className="mono" style={{ fontSize: 12, color: 'hsl(var(--danger))' }}>
                      {c.winRate}% Enemy WR
                    </span>
                  </div>
                ))}
              </section>
            </div>

            {/* Community Skins for this Hero from Mods Store */}
            {storeHeroMods.length > 0 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Shield size={15} style={{ color: 'hsl(var(--primary))' }} />
                  <h3 style={{ fontSize: 16 }}>Community {heroName} Skins & Mods</h3>
                </div>
                <div className="mod-grid">
                  {storeHeroMods.map((mod) => {
                    const inst = state.installedMods.some(
                      (i) => i.id === mod.id || (mod.remoteId && i.remoteId === mod.remoteId),
                    )
                    return (
                      <div key={mod.id} className="mod-card">
                        <div className="mod-body">
                          <div className="mod-title">{mod.name}</div>
                          <div className="mod-author">By {mod.author}</div>
                          <p className="mod-desc">{mod.description}</p>
                          <div className="mod-footer">
                            <span className="mono" style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>
                              {formatCompactNumber(mod.downloadCount)} dl
                            </span>
                            <button
                              className={`btn btn-sm ${inst ? '' : 'btn-primary'}`}
                              disabled={installingId === mod.id || inst}
                              onClick={() => onInstallMod(mod)}
                            >
                              {inst ? (
                                <>
                                  <Check size={12} /> Installed
                                </>
                              ) : (
                                <>
                                  <Download size={12} /> Install Skin
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    )
  }

  // --- MODE 1: GLOBAL HERO TIER LIST ---
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hero Meta Tier List & Unified Hub</h1>
          <p className="page-subtitle">
            Click any hero to open their unified Hub — combining live Tracklock builds, counters,
            personal notes, and your equipped VPK skin.
          </p>
        </div>
        <button className="btn" disabled={loadingMeta} onClick={onRefreshMeta}>
          <RefreshCw size={14} /> {loadingMeta ? 'Updating...' : 'Refresh Meta'}
        </button>
      </div>

      {/* Visual S+ & S Tier Quick Strip */}
      {heroMeta.length > 0 && (
        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--fg-muted))' }}>
            Current Patch Meta Leaders (S+ & S Tier)
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {heroMeta
              .filter((h) => h.tier === 'S+' || h.tier === 'S')
              .slice(0, 10)
              .map((h) => (
                <button
                  key={h.heroId}
                  className="btn btn-sm"
                  onClick={() => onSelectHeroId(h.heroId)}
                  style={{ padding: '5px 10px' }}
                >
                  {h.iconUrl && (
                    <img src={h.iconUrl} alt="" style={{ width: 20, height: 20, borderRadius: 4 }} />
                  )}
                  <span>{h.name}</span>
                  <span className="mono" style={{ color: 'hsl(var(--success))', fontSize: 11.5 }}>
                    {h.winRate}%
                  </span>
                </button>
              ))}
          </div>
        </section>
      )}

      <div className="filter-bar">
        <div className="search-wrap">
          <Search size={15} />
          <input
            className="input"
            placeholder="Filter hero name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="pill-tabs">
          {['ALL', 'S+', 'S', 'A', 'B', 'C'].map((t) => (
            <button
              key={t}
              className={`pill-tab ${tierFilter === t ? 'active' : ''}`}
              onClick={() => setTierFilter(t)}
            >
              {t === 'ALL' ? 'All Tiers' : `${t} Tier`}
            </button>
          ))}
        </div>

        <select
          className="select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'winRate' | 'pickRate' | 'kda')}
        >
          <option value="winRate">Sort: Win Rate</option>
          <option value="pickRate">Sort: Pick Rate</option>
          <option value="kda">Sort: KDA Ratio</option>
        </select>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Hero</th>
              <th>Tier</th>
              <th>Win Rate</th>
              <th>Pick Rate</th>
              <th>Avg K / D / A</th>
              <th>Avg Souls</th>
              <th>Local Loadout</th>
            </tr>
          </thead>
          <tbody>
            {filteredHeroes.map((h) => {
              const equippedSkin = state.installedMods.find(
                (m) =>
                  m.hero?.toLowerCase() === h.name.toLowerCase() &&
                  activeProfile?.enabledModIds.includes(m.id),
              )
              const hasNote = Boolean(
                state.heroNotes[h.name]?.matchupNotes ||
                  state.heroNotes[h.name]?.customBuildItems,
              )

              return (
                <tr
                  key={h.heroId}
                  className="clickable-row"
                  onClick={() => onSelectHeroId(h.heroId)}
                >
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {h.iconUrl ? (
                        <img
                          src={h.iconUrl}
                          alt={h.name}
                          style={{ width: 30, height: 30, borderRadius: 6 }}
                        />
                      ) : (
                        <div className="hero-avatar" style={{ width: 30, height: 30, fontSize: 12 }}>
                          {h.name.slice(0, 2)}
                        </div>
                      )}
                      <strong>{h.name}</strong>
                    </div>
                  </td>
                  <td>
                    <span className={tierClassName(h.tier)}>{h.tier}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 600,
                          color:
                            h.winRate >= 51.5
                              ? 'hsl(var(--success))'
                              : h.winRate < 48
                                ? 'hsl(var(--danger))'
                                : 'hsl(var(--fg))',
                        }}
                      >
                        {h.winRate}%
                      </span>
                      <div className="winbar-track">
                        <div
                          className="winbar-fill"
                          style={{ width: `${Math.min(100, Math.max(20, h.winRate))}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="mono">{h.pickRate}%</td>
                  <td className="mono">
                    {h.avgKills} / {h.avgDeaths} / {h.avgAssists}
                  </td>
                  <td className="mono">{formatCompactNumber(h.avgSouls)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {equippedSkin && (
                        <span className="tag-chip installed">Skin Active</span>
                      )}
                      {hasNote && <span className="tag-chip">Notes</span>}
                      {!equippedSkin && !hasNote && (
                        <span style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                          Open Hub →
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
