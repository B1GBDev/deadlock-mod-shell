import { useState } from 'react'
import {
  Ban,
  ExternalLink,
  Flame,
  Newspaper,
  RefreshCw,
  ScrollText,
} from 'lucide-react'
import type { DispatchPayload } from '../types'

interface DispatchViewProps {
  dispatch: DispatchPayload | null
  loading: boolean
  onRefresh: () => void
  onOpenHeroDossier: (heroId: number) => void
}

export function DispatchView({
  dispatch,
  loading,
  onRefresh,
  onOpenHeroDossier,
}: DispatchViewProps) {
  const [expandedPatchIds, setExpandedPatchIds] = useState<Record<string, boolean>>({
    '0': true,
  })
  const [feedTab, setFeedTab] = useState<'patches' | 'news'>('patches')

  const togglePatch = (id: string) => {
    setExpandedPatchIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="page-container">
      {/* 1950s Broadsheet Newspaper Masthead */}
      <header className="gazette-masthead">
        <div>
          <div className="eyebrow">
            VOL. XLIX · NEW YORK HARBOR TELEGRAPH · LIVE STEAM & DEADLOCK WIRE
          </div>
          <h1
            className="editorial-serif"
            style={{ fontSize: 32, fontWeight: 700, marginTop: 2 }}
          >
            The Cursed Apple Dispatch
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="stamp-badge">APPID 1422450 · LIVE</span>
          <button
            id="btn-refresh-dispatch"
            className="btn"
            disabled={loading}
            onClick={onRefresh}
          >
            <RefreshCw size={14} />
            <span>{loading ? 'Pulling Wire...' : 'Refresh Wire'}</span>
          </button>
        </div>
      </header>

      {!dispatch ? (
        <div
          className="surface surface-padded mono"
          style={{ textAlign: 'center', padding: 48, color: 'hsl(var(--fg-muted))' }}
        >
          Receiving live dispatches from Steam & Deadlock Telemetry Bureau...
        </div>
      ) : (
        <div className="dispatch-layout">
          {/* Left Column: Official Patch Notes & Press News */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="pill-tabs" style={{ alignSelf: 'flex-start' }}>
              <button
                className={`pill-tab ${feedTab === 'patches' ? 'active' : ''}`}
                onClick={() => setFeedTab('patches')}
              >
                <ScrollText size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                Official Patch Notes ({dispatch.patchNotes.length})
              </button>
              <button
                className={`pill-tab ${feedTab === 'news' ? 'active' : ''}`}
                onClick={() => setFeedTab('news')}
              >
                <Newspaper size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                Press & Community Wire ({dispatch.newsItems.length})
              </button>
            </div>

            {feedTab === 'patches' ? (
              dispatch.patchNotes.map((patch, idx) => {
                const isOpen = expandedPatchIds[patch.id] ?? idx < 2
                return (
                  <article key={patch.id} className="patch-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <span className="eyebrow">
                          OFFICIAL VALVE CHANGELOG · {patch.dateFormatted}
                        </span>
                        <h2
                          className="editorial-serif"
                          style={{ fontSize: 21, marginTop: 3, cursor: 'pointer' }}
                          onClick={() => togglePatch(patch.id)}
                        >
                          {patch.title}
                        </h2>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-sm"
                          onClick={() => togglePatch(patch.id)}
                        >
                          {isOpen ? 'Collapse' : `Read (${patch.bullets.length})`}
                        </button>
                        <a
                          href={patch.url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm"
                        >
                          <ExternalLink size={12} /> Steam
                        </a>
                      </div>
                    </div>

                    {isOpen ? (
                      <ul className="patch-bullets">
                        {patch.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ fontSize: 13, color: 'hsl(var(--fg-muted))' }}>
                        {patch.summary}
                      </p>
                    )}
                  </article>
                )
              })
            ) : (
              dispatch.newsItems.map((item) => (
                <article key={item.id} className="patch-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span className="stamp-badge">{item.source}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}>
                      {item.dateFormatted}
                    </span>
                  </div>
                  <h2 className="editorial-serif" style={{ fontSize: 19 }}>
                    {item.title}
                  </h2>
                  <p style={{ fontSize: 13, color: 'hsl(var(--fg-muted))', lineHeight: 1.55 }}>
                    {item.excerpt}...
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm"
                    >
                      Read Full Dispatch <ExternalLink size={12} />
                    </a>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Right Column: Top Pro Bans & Top Picks */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Top Pro / High-MMR Bans */}
            <section
              className="surface surface-padded"
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Ban size={16} style={{ color: 'hsl(var(--danger))' }} />
                  <h2 style={{ fontSize: 16 }}>Top Pro & Eternus Bans</h2>
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                  Ascendant+
                </span>
              </div>
              <p style={{ fontSize: 12, color: 'hsl(var(--fg-muted))' }}>
                Most contested hero bans in high-MMR ranked lobbies — click any hero for counters &
                builds.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2 }}>
                {dispatch.topProBans.slice(0, 8).map((row, idx) => (
                  <div
                    key={row.heroId}
                    onClick={() => onOpenHeroDossier(row.heroId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      paddingTop: 7,
                      borderTop: '1px solid hsl(var(--border) / 0.65)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                      <span
                        className="mono"
                        style={{ width: 18, fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}
                      >
                        {idx + 1}.
                      </span>
                      {row.iconUrl && (
                        <img
                          src={row.iconUrl}
                          alt=""
                          style={{ width: 26, height: 26, borderRadius: 3 }}
                        />
                      )}
                      <strong style={{ fontSize: 13.5 }}>{row.heroName}</strong>
                    </div>
                    <div className="mono" style={{ textAlign: 'right', fontSize: 12 }}>
                      <span style={{ color: 'hsl(var(--danger))', fontWeight: 700 }}>
                        {row.proBanRate}% Ban
                      </span>
                      <span style={{ color: 'hsl(var(--fg-muted))', marginLeft: 8 }}>
                        {row.winRate}% WR
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Top Contested Picks */}
            <section
              className="surface surface-padded"
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Flame size={16} style={{ color: 'hsl(var(--primary))' }} />
                  <h2 style={{ fontSize: 16 }}>Top Meta Picks</h2>
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                  Pick% · Win%
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2 }}>
                {dispatch.topPicks.slice(0, 8).map((row, idx) => (
                  <div
                    key={row.heroId}
                    onClick={() => onOpenHeroDossier(row.heroId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      paddingTop: 7,
                      borderTop: '1px solid hsl(var(--border) / 0.65)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <span
                        className="mono"
                        style={{ width: 18, fontSize: 11.5, color: 'hsl(var(--fg-muted))' }}
                      >
                        {idx + 1}.
                      </span>
                      {row.iconUrl && (
                        <img
                          src={row.iconUrl}
                          alt=""
                          style={{ width: 26, height: 26, borderRadius: 3 }}
                        />
                      )}
                      <strong style={{ fontSize: 13.5 }}>{row.heroName}</strong>
                    </div>
                    <div className="mono" style={{ textAlign: 'right', fontSize: 12 }}>
                      <span style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                        {row.proPickRate}% Pick
                      </span>
                      <span
                        style={{
                          color:
                            row.winRate >= 51
                              ? 'hsl(var(--success))'
                              : 'hsl(var(--fg-muted))',
                          marginLeft: 8,
                        }}
                      >
                        {row.winRate}% WR
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
