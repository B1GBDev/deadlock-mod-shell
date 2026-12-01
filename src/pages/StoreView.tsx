import { useMemo, useRef, useState } from 'react'
import {
  Check,
  Download,
  FolderUp,
  Heart,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import {
  DEADLOCK_HEROES,
  MOD_CATEGORIES,
  formatCompactNumber,
} from '../constants'
import type { CatalogMod, ShellState } from '../types'

interface StoreViewProps {
  state: ShellState
  catalog: CatalogMod[]
  catalogSource: 'live' | 'cache' | 'fallback'
  loadingCatalog: boolean
  installingId: string | null
  initialHeroFilter?: string
  onRefreshCatalog: () => void
  onSelectMod: (mod: CatalogMod) => void
  onQuickInstall: (mod: CatalogMod) => void
  onUploadLocalFile: (file: File) => void
}

export function StoreView({
  state,
  catalog,
  catalogSource,
  loadingCatalog,
  installingId,
  initialHeroFilter = '',
  onRefreshCatalog,
  onSelectMod,
  onQuickInstall,
  onUploadLocalFile,
}: StoreViewProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('All')
  const [hero, setHero] = useState<string>(initialHeroFilter)
  const [sortBy, setSortBy] = useState<'downloads' | 'likes' | 'recent'>('downloads')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const heroOptions = useMemo(() => {
    const dynamic = new Set<string>(DEADLOCK_HEROES)
    for (const m of catalog) {
      if (m.hero) dynamic.add(m.hero)
    }
    return Array.from(dynamic).sort()
  }, [catalog])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalog
      .filter((mod) => {
        if (category !== 'All') {
          const catLower = mod.category.toLowerCase()
          if (category === 'Skins' && !catLower.includes('skin')) return false
          if (
            category === 'HUD & UI' &&
            !catLower.includes('hud') &&
            !catLower.includes('ui')
          )
            return false
          if (category === 'Audio' && !mod.isAudio && !catLower.includes('audio') && !catLower.includes('sound'))
            return false
          if (
            category === 'Gameplay & Misc' &&
            (catLower.includes('skin') ||
              catLower.includes('hud') ||
              catLower.includes('ui') ||
              mod.isAudio)
          )
            return false
        }
        if (hero && mod.hero?.toLowerCase() !== hero.toLowerCase()) return false
        if (!q) return true
        return (
          mod.name.toLowerCase().includes(q) ||
          mod.author.toLowerCase().includes(q) ||
          (mod.hero && mod.hero.toLowerCase().includes(q)) ||
          mod.description.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        if (sortBy === 'likes') return b.likes - a.likes
        if (sortBy === 'recent')
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        return b.downloadCount - a.downloadCount
      })
  }, [catalog, query, category, hero, sortBy])

  const isModInstalled = (m: CatalogMod) =>
    state.installedMods.some(
      (inst) => inst.id === m.id || (m.remoteId && inst.remoteId === m.remoteId),
    )

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mods Store</h1>
          <p className="page-subtitle">
            Browse the live GameBanana / Deadlock Mods catalog ({catalogSource}) or drop in your
            own <code className="mono">.vpk</code> / <code className="mono">.zip</code> archives.
          </p>
        </div>
        <button
          id="btn-refresh-catalog"
          className="btn"
          disabled={loadingCatalog}
          onClick={onRefreshCatalog}
        >
          <RefreshCw size={14} />
          <span>{loadingCatalog ? 'Refreshing...' : 'Refresh Feed'}</span>
        </button>
      </div>

      {/* Local File Dropzone */}
      <div
        className={`dropzone ${dragging ? 'dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const f = e.dataTransfer.files?.[0]
          if (f) onUploadLocalFile(f)
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <FolderUp size={20} style={{ color: 'hsl(var(--primary))' }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 13.5 }}>
              Have a personal <code className="mono">.vpk</code> or <code className="mono">.zip</code> mod file?
            </div>
            <div style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
              Drag & drop here to extract, stage, and deploy directly into{' '}
              <code className="mono">citadel/addons</code>.
            </div>
          </div>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".vpk,.zip"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onUploadLocalFile(f)
              e.target.value = ''
            }}
          />
          <button
            id="btn-import-local-vpk"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderUp size={14} /> Choose .vpk / .zip
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-wrap">
          <Search size={15} />
          <input
            id="input-store-search"
            className="input"
            placeholder="Search mods, heroes, or authors..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="pill-tabs">
          {MOD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`pill-tab ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          id="select-store-hero"
          className="select"
          value={hero}
          onChange={(e) => setHero(e.target.value)}
        >
          <option value="">All Heroes</option>
          {heroOptions.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>

        <select
          id="select-store-sort"
          className="select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'downloads' | 'likes' | 'recent')}
        >
          <option value="downloads">Most Downloaded</option>
          <option value="likes">Most Liked</option>
          <option value="recent">Recently Updated</option>
        </select>

        {(query || category !== 'All' || hero) && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setQuery('')
              setCategory('All')
              setHero('')
            }}
          >
            <X size={13} /> Clear
          </button>
        )}
      </div>

      <div style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))' }}>
        Showing <strong>{filtered.length}</strong> mod{filtered.length === 1 ? '' : 's'}
        {hero ? ` for ${hero}` : ''}
      </div>

      {filtered.length === 0 ? (
        <div className="surface surface-padded" style={{ textAlign: 'center', padding: 40 }}>
          <h3 style={{ fontSize: 17 }}>No matching mods found</h3>
          <p style={{ color: 'hsl(var(--fg-muted))', marginTop: 6 }}>
            Try clearing your search or switching hero/category filters.
          </p>
        </div>
      ) : (
        <div className="mod-grid">
          {filtered.map((mod) => {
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
                    {mod.description || 'Community VPK package for Deadlock.'}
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
                          <Check size={12} /> Details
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
      )}
    </div>
  )
}
