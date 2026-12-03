import { useEffect, useState } from 'react'
import { Clock, Pause, Play, RotateCcw, ShieldCheck, Zap } from 'lucide-react'

interface TimingRule {
  id: string
  title: string
  firstSpawnS: number
  intervalS: number | null
  summary: string
  details: string[]
}

const TIMING_RULES: TimingRule[] = [
  {
    id: 'small-camps',
    title: 'Small Neutral Camps',
    firstSpawnS: 120,
    intervalS: 240,
    summary: 'First spawn at 2:00 · Respawns every 4:00',
    details: [
      'Fast lane-adjacent soul top-up between waves without missing trooper souls.',
      'Clear right after shoving wave into enemy Guardian.',
    ],
  },
  {
    id: 'bridge-buffs',
    title: 'Bridge Power Buffs',
    firstSpawnS: 300,
    intervalS: 300,
    summary: 'First spawn at 5:00 · Respawns every 5:00 (10:00, 15:00, 20:00...)',
    details: [
      'Two bridge runes spawn every 5 minutes: Gun, Survival, Spirit, or Movement.',
      'Duration & potency scale upward as match time progresses — contest at X:55!',
    ],
  },
  {
    id: 'medium-large',
    title: 'Medium & Large Camps / Sinners Sacrifice',
    firstSpawnS: 480,
    intervalS: 300,
    summary: 'Medium @ 6:00 · Large & Sinners Sacrifice @ 8:00 (5:00 respawn)',
    details: [
      'Sinners Sacrifice (slot machines): time a Heavy Melee on the final jackpot light for multiple Permanent Golden Statue Buffs!',
      'Break crates & golden statues along rotation paths starting at 2:00.',
    ],
  },
  {
    id: 'soul-urn',
    title: 'Soul Urn Delivery',
    firstSpawnS: 600,
    intervalS: 300,
    summary: 'First spawn at 10:00 · Respawns every 5:00 after delivery',
    details: [
      'Grants team-wide souls + bonus souls & Ability Point to the carrier.',
      'Alternates left/right drop-off pads; comeback visibility adjustments apply when behind.',
    ],
  },
  {
    id: 'mid-boss',
    title: 'Mid-Boss & Rejuvenator Crystal',
    firstSpawnS: 600,
    intervalS: 420,
    summary: 'Spawns at 10:00 · Respawns in 7:00 → 6:00 → 5:00',
    details: [
      'Drops the Rejuvenator crystal after a brief descent — Heavy Melee right as it lands.',
      'Grants fast respawn credit, supercharged lane troopers, and combat stat buffs.',
    ],
  },
]

const FLEX_SLOTS = [
  { slot: 'Flex Slot #1', unlock: 'Destroy 3 Enemy Guardians' },
  { slot: 'Flex Slot #2', unlock: 'Destroy 2 Enemy Walkers' },
  { slot: 'Flex Slot #3', unlock: 'Destroy All 4 Enemy Walkers' },
  { slot: 'Flex Slot #4', unlock: 'Destroy 1 Set of Base Guardians + Shrine' },
]

function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function secondsUntilNext(rule: TimingRule, elapsed: number): number | null {
  if (elapsed < rule.firstSpawnS) return rule.firstSpawnS - elapsed
  if (!rule.intervalS) return null
  const sinceFirst = elapsed - rule.firstSpawnS
  const rem = sinceFirst % rule.intervalS
  return rem === 0 ? 0 : rule.intervalS - rem
}

export function TimersReferenceView() {
  const [matchSeconds, setMatchSeconds] = useState(0)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setMatchSeconds((s) => s + 1)
    }, 1000)
    return () => clearInterval(id)
  }, [running])

  const upcoming = TIMING_RULES.map((rule) => ({
    rule,
    inSec: secondsUntilNext(rule, matchSeconds),
  }))
    .filter((x) => x.inSec !== null)
    .sort((a, b) => a.inSec! - b.inSec!)

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Match Timings & Live Objective Clock</h1>
          <p className="page-subtitle">
            Quick reference for Mid-Boss, Soul Urn, Bridge Buffs, and Sinners Sacrifice — plus a
            second-screen match timer you can sync to your live game clock.
          </p>
        </div>
      </div>

      {/* Interactive Second-Monitor Match Clock */}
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
          <div
            className="mono"
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: running ? 'hsl(var(--primary))' : 'hsl(var(--fg))',
              padding: '6px 16px',
              borderRadius: 10,
              background: 'hsl(var(--bg))',
              border: '1px solid hsl(var(--border))',
            }}
          >
            {fmtClock(matchSeconds)}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>
              Companion Match Clock {running ? '(Live)' : '(Paused)'}
            </div>
            {upcoming[0] && (
              <div className="mono" style={{ fontSize: 12.5, color: 'hsl(var(--success))', marginTop: 3 }}>
                Next window: {upcoming[0].rule.title} in {fmtClock(upcoming[0].inSec!)}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="btn-toggle-match-clock"
            className="btn btn-primary"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? <Pause size={14} /> : <Play size={14} />}
            <span>{running ? 'Pause Clock' : 'Start @ 0:00'}</span>
          </button>
          <button
            className="btn"
            onClick={() => setMatchSeconds((s) => Math.max(0, s - 10))}
          >
            -10s
          </button>
          <button className="btn" onClick={() => setMatchSeconds((s) => s + 10)}>
            +10s
          </button>
          <button className="btn" onClick={() => setMatchSeconds((s) => s + 60)}>
            +1m
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              setRunning(false)
              setMatchSeconds(0)
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </section>

      {/* Objective Cards */}
      <div className="two-col-grid">
        {TIMING_RULES.map((rule) => {
          const nextIn = secondsUntilNext(rule, matchSeconds)
          const imminent = nextIn !== null && nextIn <= 35 && running
          return (
            <section
              key={rule.id}
              className="surface surface-padded"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                background: imminent ? 'hsl(var(--primary) / 0.08)' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={15} style={{ color: 'hsl(var(--primary))' }} />
                  <h2 style={{ fontSize: 16 }}>{rule.title}</h2>
                </div>
                {nextIn !== null && (
                  <span className={`tag-chip ${imminent ? 'installed' : ''}`}>
                    in {fmtClock(nextIn)}
                  </span>
                )}
              </div>

              <div className="mono" style={{ fontSize: 12, color: 'hsl(var(--primary))' }}>
                {rule.summary}
              </div>

              <ul style={{ margin: '4px 0 0', paddingLeft: 18, color: 'hsl(var(--fg-muted))', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {rule.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </section>
          )
        })}

        {/* Flex Slot Unlocks */}
        <section className="surface surface-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={15} style={{ color: 'hsl(var(--primary))' }} />
            <h2 style={{ fontSize: 16 }}>Flex Item Slot Unlock Conditions</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {FLEX_SLOTS.map((f) => (
              <div
                key={f.slot}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '7px 10px',
                  borderRadius: 6,
                  background: 'hsl(var(--bg))',
                  border: '1px solid hsl(var(--border))',
                  fontSize: 12.5,
                }}
              >
                <strong className="mono" style={{ color: 'hsl(var(--primary))' }}>
                  {f.slot}
                </strong>
                <span>{f.unlock}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'hsl(var(--fg-muted))', marginTop: 2 }}>
            <Zap size={13} /> Tip: Prioritize securing 2 Walkers mid-game to unlock your power-spike Flex Slot #2.
          </div>
        </section>
      </div>
    </div>
  )
}
