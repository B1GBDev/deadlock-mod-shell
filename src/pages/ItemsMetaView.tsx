import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { api } from '../api'
import { formatCompactNumber } from '../constants'
import type { ItemMetaRow } from '../types'

export function ItemsMetaView() {
  const [items, setItems] = useState<ItemMetaRow[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [slot, setSlot] = useState<'all' | 'weapon' | 'vitality' | 'spirit'>('all')
  const [tier, setTier] = useState<number>(0)
  const [sortBy, setSortBy] = useState<'winRate' | 'matches' | 'buyTime'>('winRate')

  useEffect(() => {
    api
      .getItemMeta()
      .then((res) => setItems(res.items))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...items]
      .filter((it) => {
        if (slot !== 'all' && it.slot !== slot) return false
        if (tier > 0 && it.tier !== tier) return false
        if (q && !it.name.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'matches') return b.matches - a.matches
        if (sortBy === 'buyTime') return a.avgBuyTimeS - b.avgBuyTimeS
        return b.winRate - a.winRate
      })
  }, [items, query, slot, tier, sortBy])

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Shop Item Analytics</h1>
          <p className="page-subtitle">
            Global Weapon, Vitality, and Spirit upgrade winrates, purchase volume, and average buy
            timings.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-wrap">
          <Search size={15} />
          <input
            className="input"
            placeholder="Search items (Torment Pulse, Boundless Spirit, Glass Cannon...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="pill-tabs">
          {(['all', 'weapon', 'vitality', 'spirit'] as const).map((s) => (
            <button
              key={s}
              className={`pill-tab ${slot === s ? 'active' : ''}`}
              onClick={() => setSlot(s)}
              style={{ textTransform: 'capitalize' }}
            >
              {s === 'all' ? 'All Slots' : s}
            </button>
          ))}
        </div>

        <select
          className="select"
          value={tier}
          onChange={(e) => setTier(Number(e.target.value))}
        >
          <option value={0}>All Tiers</option>
          <option value={1}>Tier 1 (800)</option>
          <option value={2}>Tier 2 (1,600)</option>
          <option value={3}>Tier 3 (3,200)</option>
          <option value={4}>Tier 4 (6,400+)</option>
        </select>

        <select
          className="select"
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as 'winRate' | 'matches' | 'buyTime')
          }
        >
          <option value="winRate">Highest Win Rate</option>
          <option value="matches">Most Purchased</option>
          <option value="buyTime">Earliest Purchase Timing</option>
        </select>
      </div>

      {loading ? (
        <div className="surface surface-padded mono" style={{ textAlign: 'center', padding: 44, color: 'hsl(var(--fg-muted))' }}>
          Loading Deadlock shop analytics...
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Slot</th>
                <th>Tier & Cost</th>
                <th>Win Rate</th>
                <th>Matches Picked</th>
                <th>Avg Buy Time</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 120).map((it) => (
                <tr key={it.itemId}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {it.imageUrl && (
                        <img
                          src={it.imageUrl}
                          alt=""
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 5,
                            background: 'hsl(var(--bg))',
                          }}
                        />
                      )}
                      <strong>{it.name}</strong>
                    </div>
                  </td>
                  <td>
                    <span className={`slot-badge slot-${it.slot}`}>{it.slot}</span>
                  </td>
                  <td className="mono">
                    T{it.tier} · {it.cost.toLocaleString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 600,
                          color:
                            it.winRate >= 53
                              ? 'hsl(var(--success))'
                              : 'hsl(var(--fg))',
                        }}
                      >
                        {it.winRate}%
                      </span>
                      <div className="winbar-track">
                        <div
                          className="winbar-fill"
                          style={{ width: `${Math.min(100, it.winRate)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="mono">{formatCompactNumber(it.matches)}</td>
                  <td className="mono">
                    {Math.floor(it.avgBuyTimeS / 60)}:
                    {String(it.avgBuyTimeS % 60).padStart(2, '0')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
