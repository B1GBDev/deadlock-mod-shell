import { useEffect, useState } from 'react'
import { BookmarkPlus, ExternalLink, Trophy } from 'lucide-react'
import { api } from '../api'
import { formatCompactNumber } from '../constants'
import type {
  HeroMetaRow,
  LeaderboardEntry,
  RankDistributionBucket,
  SavedPlayerRef,
} from '../types'

interface LeaderboardsViewProps {
  heroMeta: HeroMetaRow[]
  onInspectPlayer: (accountId: number) => void
  onSaveWatchlist: (player: SavedPlayerRef) => void
}

const REGIONS = [
  { id: 'NAmerica', label: 'North America' },
  { id: 'Europe', label: 'Europe' },
  { id: 'Asia', label: 'Asia' },
  { id: 'SAmerica', label: 'South America' },
  { id: 'Oceania', label: 'Oceania' },
]

export function LeaderboardsView({
  heroMeta,
  onInspectPlayer,
  onSaveWatchlist,
}: LeaderboardsViewProps) {
  const [region, setRegion] = useState('NAmerica')
  const [heroId, setHeroId] = useState<number>(0)
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [distribution, setDistribution] = useState<RankDistributionBucket[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .getLeaderboard(region, heroId || undefined)
      .then((res) => {
        if (!cancelled) {
          setEntries(res.entries)
          setDistribution(res.distribution)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [region, heroId])

  const maxShare = Math.max(1, ...distribution.map((d) => d.sharePct))

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Leaderboards & Rank Distribution</h1>
          <p className="page-subtitle">
            Browse top ranked players globally or per hero — click any player to inspect their match
            history or add them to your Watchlist.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          >
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={heroId}
            onChange={(e) => setHeroId(Number(e.target.value))}
          >
            <option value={0}>Overall Ranked Ladder</option>
            {[...heroMeta]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((h) => (
                <option key={h.heroId} value={h.heroId}>
                  {h.name} Leaderboard
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className="crosshair-layout">
        {/* Left: Top 50 Ladder */}
        <div className="data-table-wrap">
          {loading ? (
            <div className="mono" style={{ padding: 40, textAlign: 'center', color: 'hsl(var(--fg-muted))' }}>
              Loading {region} ladder...
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Player</th>
                  <th>Signature Heroes</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((row) => (
                  <tr key={`${row.rank}-${row.accountName}`}>
                    <td className="mono" style={{ fontWeight: 700, color: row.rank <= 3 ? 'hsl(var(--primary))' : 'inherit' }}>
                      #{row.rank}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{row.accountName}</div>
                      {row.accountId && (
                        <div className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                          #{row.accountId}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        {row.topHeroes.map((th) =>
                          th.iconUrl ? (
                            <img
                              key={th.id}
                              src={th.iconUrl}
                              alt={th.name}
                              title={th.name}
                              style={{ width: 24, height: 24, borderRadius: 4 }}
                            />
                          ) : (
                            <span key={th.id} className="tag-chip">
                              {th.name}
                            </span>
                          ),
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {row.accountId ? (
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="btn btn-sm"
                            onClick={() => onInspectPlayer(row.accountId!)}
                            title="Open full match history"
                          >
                            <ExternalLink size={12} /> Stats
                          </button>
                          <button
                            className="btn btn-sm"
                            onClick={() =>
                              onSaveWatchlist({
                                accountId: row.accountId!,
                                personaName: row.accountName,
                                note: `${region} #${row.rank}`,
                              })
                            }
                            title="Add to Watchlist"
                          >
                            <BookmarkPlus size={12} />
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>
                          Private ID
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Right: Rank Distribution Curve */}
        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={16} style={{ color: 'hsl(var(--primary))' }} />
            <h2 style={{ fontSize: 16 }}>Community Rank Distribution</h2>
          </div>
          <p style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))' }}>
            Player distribution across Deadlock ranked badge tiers.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 4 }}>
            {distribution.map((bucket) => (
              <div key={bucket.tier} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span style={{ fontWeight: 600 }}>{bucket.name}</span>
                  <span className="mono" style={{ color: 'hsl(var(--fg-muted))', fontSize: 11.5 }}>
                    {bucket.sharePct}% ({formatCompactNumber(bucket.players)})
                  </span>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: 'hsl(var(--bg))',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${(bucket.sharePct / maxShare) * 100}%`,
                      background: bucket.color || 'hsl(var(--primary))',
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
