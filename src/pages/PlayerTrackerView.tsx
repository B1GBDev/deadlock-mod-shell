import { useCallback, useEffect, useState } from 'react'
import {
  BookmarkPlus,
  ExternalLink,
  Pin,
  PinOff,
  Search,
  Trash2,
  Trophy,
  UserCheck,
} from 'lucide-react'
import { api } from '../api'
import { formatCompactNumber } from '../constants'
import type {
  NavSection,
  PlayerProfileSummary,
  PlayerSearchHit,
  SavedPlayerRef,
  ShellState,
} from '../types'

interface PlayerTrackerViewProps {
  state: ShellState
  initialAccountId?: number | null
  onPinAccount: (acc: SavedPlayerRef | null) => void
  onSaveWatchlist: (acc: SavedPlayerRef) => void
  onRemoveWatchlist: (accountId: number) => void
  onOpenHeroDossier: (heroId: number, heroName: string) => void
  onNavigate: (nav: NavSection) => void
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatRelativeTime(unixSec: number): string {
  if (!unixSec) return ''
  const diffMin = Math.max(1, Math.round((Date.now() / 1000 - unixSec) / 60))
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 48) return `${diffHr}h ago`
  return `${Math.round(diffHr / 24)}d ago`
}

export function PlayerTrackerView({
  state,
  initialAccountId,
  onPinAccount,
  onSaveWatchlist,
  onRemoveWatchlist,
  onOpenHeroDossier,
}: PlayerTrackerViewProps) {
  const defaultTargetId =
    initialAccountId ||
    state.pinnedAccount?.accountId ||
    state.watchlist[0]?.accountId ||
    278919272

  const [activeAccountId, setActiveAccountId] = useState<number>(defaultTargetId)
  const [profile, setProfile] = useState<PlayerProfileSummary | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [searchHits, setSearchHits] = useState<PlayerSearchHit[]>([])
  const [searching, setSearching] = useState(false)
  const [subTab, setSubTab] = useState<'matches' | 'heroes'>('matches')

  useEffect(() => {
    if (initialAccountId) {
      setActiveAccountId(initialAccountId)
    }
  }, [initialAccountId])

  const loadPlayer = useCallback(async (accountId: number) => {
    setLoadingProfile(true)
    try {
      const res = await api.getPlayerProfile(accountId)
      setProfile(res.profile)
    } catch {
      setProfile(null)
    } finally {
      setLoadingProfile(false)
    }
  }, [])

  useEffect(() => {
    if (activeAccountId) {
      loadPlayer(activeAccountId)
    }
  }, [activeAccountId, loadPlayer])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearching(true)
    try {
      const res = await api.searchPlayers(searchQuery.trim())
      setSearchHits(res.hits)
      if (res.hits.length === 1) {
        setActiveAccountId(res.hits[0].accountId)
        setSearchHits([])
      }
    } catch {
      setSearchHits([])
    } finally {
      setSearching(false)
    }
  }

  const isPinned =
    profile && state.pinnedAccount?.accountId === profile.accountId
  const inWatchlist =
    profile && state.watchlist.some((w) => w.accountId === profile.accountId)

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Player Tracker & Watchlist</h1>
          <p className="page-subtitle">
            Look up any Steam name, Steam64 ID, or Deadlock Account ID — pin your own ID so your
            stats load automatically on launch.
          </p>
        </div>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, minWidth: 310 }}>
          <div className="search-wrap" style={{ minWidth: 220 }}>
            <Search size={15} />
            <input
              id="input-player-search"
              className="input"
              placeholder="Steam name, Steam64, or Account ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button id="btn-player-search" type="submit" className="btn btn-primary" disabled={searching}>
            {searching ? 'Searching...' : 'Lookup'}
          </button>
        </form>
      </div>

      {/* Search Results Dropdown Panel */}
      {searchHits.length > 0 && (
        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: 'hsl(var(--fg-muted))' }}>
              Matching Steam Profiles ({searchHits.length})
            </span>
            <button className="btn btn-ghost btn-sm" onClick={() => setSearchHits([])}>
              Dismiss
            </button>
          </div>
          <div className="mod-grid">
            {searchHits.map((hit) => (
              <button
                key={hit.accountId}
                className="surface"
                onClick={() => {
                  setActiveAccountId(hit.accountId)
                  setSearchHits([])
                }}
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {hit.avatarUrl ? (
                  <img
                    src={hit.avatarUrl}
                    alt=""
                    style={{ width: 34, height: 34, borderRadius: 6 }}
                  />
                ) : (
                  <div className="hero-avatar">{hit.personaName.slice(0, 2)}</div>
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {hit.personaName}
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                    #{hit.accountId} · {hit.rankLabel} · {hit.matchesLast30d}m/30d
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Pinned & Friends Watchlist Strip */}
      <div
        className="surface"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: 12, color: 'hsl(var(--fg-muted))', fontWeight: 600, marginRight: 4 }}>
          Quick Switch:
        </span>

        {state.pinnedAccount && (
          <button
            className={`btn btn-sm ${activeAccountId === state.pinnedAccount.accountId ? 'btn-primary' : ''}`}
            onClick={() => setActiveAccountId(state.pinnedAccount!.accountId)}
          >
            <Pin size={12} />
            <span>{state.pinnedAccount.personaName} (Me)</span>
          </button>
        )}

        {state.watchlist
          .filter((w) => w.accountId !== state.pinnedAccount?.accountId)
          .map((w) => (
            <div key={w.accountId} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              <button
                className={`btn btn-sm ${activeAccountId === w.accountId ? 'btn-primary' : ''}`}
                onClick={() => setActiveAccountId(w.accountId)}
                title={w.note || `Account #${w.accountId}`}
              >
                <span>{w.personaName}</span>
              </button>
              <button
                className="icon-btn"
                style={{ width: 24, height: 24 }}
                onClick={() => onRemoveWatchlist(w.accountId)}
                title={`Remove ${w.personaName} from Watchlist`}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
      </div>

      {/* Active Player Profile Header & Stats */}
      {loadingProfile ? (
        <div className="surface surface-padded mono" style={{ textAlign: 'center', padding: 42, color: 'hsl(var(--fg-muted))' }}>
          Loading match telemetry from api.deadlock-api.com...
        </div>
      ) : !profile ? (
        <div className="surface surface-padded" style={{ textAlign: 'center', padding: 40 }}>
          <h3>Could not load player #{activeAccountId}</h3>
          <p style={{ color: 'hsl(var(--fg-muted))', marginTop: 6 }}>
            Search by Steam username or enter a valid Deadlock Account ID above.
          </p>
        </div>
      ) : (
        <>
          <section
            className="surface surface-padded"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.personaName}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 10,
                    border: '1px solid hsl(var(--border))',
                  }}
                />
              ) : (
                <div className="hero-avatar" style={{ width: 56, height: 56, fontSize: 18 }}>
                  {profile.personaName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: 22 }}>{profile.personaName}</h2>
                  <span className="tag-chip installed">
                    <Trophy size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                    {profile.estimatedRank}
                  </span>
                </div>
                <div className="mono" style={{ fontSize: 12, color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
                  Account ID: {profile.accountId} · Last {profile.matchesAnalyzed} matches analyzed
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 7 }}>
                  {profile.recentMatches.slice(0, 10).map((m) => (
                    <span
                      key={m.matchId}
                      title={`${m.heroName}: ${m.won ? 'Win' : 'Loss'} (${m.kills}/${m.deaths}/${m.assists})`}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 3,
                        fontSize: 10,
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
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                id="btn-pin-my-account"
                className={`btn ${isPinned ? '' : 'btn-primary'}`}
                onClick={() =>
                  onPinAccount(
                    isPinned
                      ? null
                      : {
                          accountId: profile.accountId,
                          personaName: profile.personaName,
                          avatarUrl: profile.avatarUrl,
                        },
                  )
                }
              >
                {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                <span>{isPinned ? 'Unpin My Account' : 'Pin as My Account'}</span>
              </button>

              {!inWatchlist && (
                <button
                  id="btn-add-watchlist"
                  className="btn"
                  onClick={() =>
                    onSaveWatchlist({
                      accountId: profile.accountId,
                      personaName: profile.personaName,
                      avatarUrl: profile.avatarUrl,
                    })
                  }
                >
                  <BookmarkPlus size={14} /> Save to Watchlist
                </button>
              )}

              {profile.profileUrl && (
                <a
                  href={profile.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn"
                >
                  <ExternalLink size={14} /> Steam
                </a>
              )}
            </div>
          </section>

          <section className="stat-strip">
            <div className="stat-tile">
              <div className="stat-label">Recent Win Rate</div>
              <div
                className="stat-value"
                style={{
                  color:
                    profile.recentWinRate >= 50
                      ? 'hsl(var(--success))'
                      : 'hsl(var(--fg))',
                }}
              >
                {profile.recentWinRate}%
              </div>
              <div className="stat-meta">Last {profile.matchesAnalyzed} games</div>
            </div>
            <div className="stat-tile">
              <div className="stat-label">Average K / D / A</div>
              <div className="stat-value">{profile.avgKda}</div>
              <div className="stat-meta">Recent form average</div>
            </div>
            <div className="stat-tile">
              <div className="stat-label">Souls / Min</div>
              <div className="stat-value">{formatCompactNumber(profile.avgSoulsPerMin)}</div>
              <div className="stat-meta">Economy efficiency</div>
            </div>
            <div className="stat-tile">
              <div className="stat-label">Most Played Hero</div>
              <div className="stat-value" style={{ fontSize: 19 }}>
                {profile.heroBreakdown[0]?.heroName || '—'}
              </div>
              <div className="stat-meta">
                {profile.heroBreakdown[0]
                  ? `${profile.heroBreakdown[0].matches} games (${profile.heroBreakdown[0].winRate}% WR)`
                  : 'No hero records'}
              </div>
            </div>
          </section>

          <div className="pill-tabs" style={{ alignSelf: 'flex-start' }}>
            <button
              className={`pill-tab ${subTab === 'matches' ? 'active' : ''}`}
              onClick={() => setSubTab('matches')}
            >
              Recent Matches ({profile.recentMatches.length})
            </button>
            <button
              className={`pill-tab ${subTab === 'heroes' ? 'active' : ''}`}
              onClick={() => setSubTab('heroes')}
            >
              Personal Hero Pool ({profile.heroBreakdown.length})
            </button>
          </div>

          {subTab === 'matches' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {profile.recentMatches.length === 0 ? (
                <div className="surface surface-padded" style={{ color: 'hsl(var(--fg-muted))' }}>
                  No public ingested matches found for this account yet.
                </div>
              ) : (
                profile.recentMatches.map((m) => (
                  <div key={m.matchId} className="match-row">
                    <div>
                      <span className={`match-outcome-pill ${m.won ? 'win' : 'loss'}`}>
                        {m.won ? 'VICTORY' : 'DEFEAT'}
                      </span>
                      <div className="mono" style={{ fontSize: 10.5, color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
                        {formatDuration(m.durationS)}
                      </div>
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                      onClick={() => onOpenHeroDossier(m.heroId, m.heroName)}
                      title={`Open ${m.heroName} Unified Hero Hub`}
                    >
                      {m.heroIcon ? (
                        <img
                          src={m.heroIcon}
                          alt={m.heroName}
                          style={{ width: 34, height: 34, borderRadius: 6 }}
                        />
                      ) : (
                        <div className="hero-avatar">{m.heroName.slice(0, 2)}</div>
                      )}
                      <div>
                        <div style={{ fontWeight: 600 }}>{m.heroName}</div>
                        <div className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                          #{m.matchId} · {formatRelativeTime(m.startTime)}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {m.kills} / {m.deaths} / {m.assists}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>
                        K / D / A
                      </div>
                    </div>

                    <div>
                      <div className="mono" style={{ fontWeight: 600, color: 'hsl(var(--primary))' }}>
                        {formatCompactNumber(m.netWorth)} ({m.soulsPerMin}/m)
                      </div>
                      <div style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>
                        {m.lastHits} LH · {m.denies} DN
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span className="tag-chip">{m.rankLabel}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hero</th>
                    <th>Matches</th>
                    <th>Win Rate</th>
                    <th>Avg K / D / A</th>
                    <th>Souls / Min</th>
                    <th>Dmg / Min</th>
                    <th>Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.heroBreakdown.map((h) => (
                    <tr
                      key={h.heroId}
                      className="clickable-row"
                      onClick={() => onOpenHeroDossier(h.heroId, h.heroName)}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {h.heroIcon ? (
                            <img
                              src={h.heroIcon}
                              alt={h.heroName}
                              style={{ width: 28, height: 28, borderRadius: 5 }}
                            />
                          ) : (
                            <UserCheck size={16} />
                          )}
                          <strong>{h.heroName}</strong>
                        </div>
                      </td>
                      <td className="mono">{h.matches}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            className="mono"
                            style={{
                              color:
                                h.winRate >= 52
                                  ? 'hsl(var(--success))'
                                  : 'hsl(var(--fg))',
                            }}
                          >
                            {h.winRate}%
                          </span>
                          <div className="winbar-track">
                            <div
                              className="winbar-fill"
                              style={{ width: `${Math.min(100, h.winRate)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="mono">{h.kda}</td>
                      <td className="mono">{h.soulsPerMin}</td>
                      <td className="mono">{h.damagePerMin}</td>
                      <td className="mono">{h.accuracy}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
