import { useMemo, useState } from 'react'
import { Compass, Search, ShieldCheck } from 'lucide-react'
import { DEADLOCK_HEROES } from '../constants'
import type { InstalledMod, NavSection, ShellState } from '../types'

interface SkinsViewProps {
  state: ShellState
  busy: boolean
  onToggleSingleSkinRule: (next: boolean) => void
  onEquipHeroSkin: (hero: string, modId: string | null) => void
  onBrowseHeroInStore: (hero: string) => void
  onNavigate: (nav: NavSection) => void
}

export function SkinsView({
  state,
  busy,
  onToggleSingleSkinRule,
  onEquipHeroSkin,
  onBrowseHeroInStore,
}: SkinsViewProps) {
  const [filter, setFilter] = useState('')
  const [onlyEquipped, setOnlyEquipped] = useState(false)

  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]

  const allHeroes = useMemo(() => {
    const set = new Set<string>(DEADLOCK_HEROES)
    for (const m of state.installedMods) {
      if (m.hero) set.add(m.hero)
    }
    return Array.from(set).sort()
  }, [state.installedMods])

  const skinsByHero = useMemo(() => {
    const map = new Map<string, InstalledMod[]>()
    for (const mod of state.installedMods) {
      if (mod.hero) {
        const list = map.get(mod.hero) ?? []
        list.push(mod)
        map.set(mod.hero, list)
      }
    }
    return map
  }, [state.installedMods])

  const visibleHeroes = allHeroes.filter((hero) => {
    if (filter && !hero.toLowerCase().includes(filter.toLowerCase())) return false
    if (onlyEquipped) {
      const heroMods = skinsByHero.get(hero) ?? []
      const hasActive = heroMods.some((m) => activeProfile?.enabledModIds.includes(m.id))
      return hasActive
    }
    return true
  })

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hero Skins Wardrobe</h1>
          <p className="page-subtitle">
            Assign a single active client-side skin per hero so VPK model overrides never clash.
          </p>
        </div>

        <div
          className="surface"
          style={{
            padding: '8px 13px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <ShieldCheck size={15} style={{ color: 'hsl(var(--primary))' }} />
          <span style={{ fontSize: 12.5, fontWeight: 500 }}>
            Enforce 1 active skin per hero
          </span>
          <button
            id="switch-single-skin-rule"
            className={`switch ${state.singleSkinPerHero ? 'on' : ''}`}
            onClick={() => onToggleSingleSkinRule(!state.singleSkinPerHero)}
            disabled={busy}
          >
            <span className="switch-knob" />
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-wrap">
          <Search size={15} />
          <input
            id="input-hero-search"
            className="input"
            placeholder="Filter heroes (Yamato, Billy, Wraith, Shiv...)"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <button
          className={`btn ${onlyEquipped ? 'btn-primary' : ''}`}
          onClick={() => setOnlyEquipped((v) => !v)}
        >
          {onlyEquipped ? 'Showing Custom Equipped' : 'All Heroes'}
        </button>
      </div>

      <div className="hero-grid">
        {visibleHeroes.map((hero) => {
          const available = skinsByHero.get(hero) ?? []
          const equipped = available.find((m) =>
            activeProfile?.enabledModIds.includes(m.id),
          )
          const initials = hero
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()

          return (
            <div key={hero} className="hero-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="hero-avatar">{initials}</div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 }}>
                    {hero}
                  </div>
                  <div style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                    {available.length} skin{available.length === 1 ? '' : 's'} installed
                  </div>
                </div>
              </div>

              <select
                className="select"
                value={equipped?.id || ''}
                disabled={busy || available.length === 0}
                onChange={(e) =>
                  onEquipHeroSkin(hero, e.target.value ? e.target.value : null)
                }
                style={{ width: '100%', fontSize: 12.5 }}
              >
                <option value="">Default Valve Model (Vanilla)</option>
                {available.map((skin) => (
                  <option key={skin.id} value={skin.id}>
                    {skin.name}
                  </option>
                ))}
              </select>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 'auto',
                }}
              >
                <span
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: equipped ? 'hsl(var(--success))' : 'hsl(var(--fg-muted))',
                  }}
                >
                  {equipped ? 'Equipped' : 'Default look'}
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => onBrowseHeroInStore(hero)}
                >
                  <Compass size={12} /> Find Skins
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
