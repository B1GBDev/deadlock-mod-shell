import fs from 'node:fs'
import path from 'node:path'
import { DATA_DIR } from './modEngine.js'

const DEADLOCK_API = 'https://api.deadlock-api.com'
const TRACKER_CACHE_DIR = path.join(DATA_DIR, 'tracker-cache')

export interface HeroAssetInfo {
  id: number
  name: string
  iconUrl: string | null
  cardUrl: string | null
}

export interface ItemAssetInfo {
  id: number
  name: string
  slot: 'weapon' | 'vitality' | 'spirit' | 'ability'
  tier: number
  cost: number
  imageUrl: string | null
}

export interface RankTierInfo {
  tier: number
  name: string
  color: string
}

export interface HeroMetaRow {
  heroId: number
  name: string
  iconUrl: string | null
  cardUrl: string | null
  tier: 'S+' | 'S' | 'A' | 'B' | 'C'
  winRate: number
  pickRate: number
  matches: number
  avgKills: number
  avgDeaths: number
  avgAssists: number
  avgSouls: number
  avgDamage: number
}

export interface ItemMetaRow {
  itemId: number
  name: string
  slot: 'weapon' | 'vitality' | 'spirit'
  tier: number
  cost: number
  imageUrl: string | null
  winRate: number
  matches: number
  avgBuyTimeS: number
}

export interface HeroMatchupRow {
  heroId: number
  heroName: string
  iconUrl: string | null
  winRate: number
  matches: number
}

export interface HeroDossier {
  hero: HeroMetaRow
  topItems: {
    weapon: ItemMetaRow[]
    vitality: ItemMetaRow[]
    spirit: ItemMetaRow[]
  }
  abilityOrder: Array<{ id: number; name: string; imageUrl: string | null }>
  abilityOrderWinRate: number
  abilityOrderMatches: number
  bestSynergies: HeroMatchupRow[]
  countersAgainstHero: HeroMatchupRow[]
}

export interface PlayerSearchHit {
  accountId: number
  personaName: string
  avatarUrl: string | null
  countryCode: string | null
  matchesLast30d: number
  badge: number | null
  rankLabel: string
}

export interface PlayerMatchRow {
  matchId: number
  heroId: number
  heroName: string
  heroIcon: string | null
  won: boolean
  kills: number
  deaths: number
  assists: number
  netWorth: number
  soulsPerMin: number
  lastHits: number
  denies: number
  durationS: number
  startTime: number
  badge: number | null
  rankLabel: string
}

export interface PlayerHeroStatRow {
  heroId: number
  heroName: string
  heroIcon: string | null
  matches: number
  wins: number
  winRate: number
  kda: string
  avgKills: number
  avgDeaths: number
  avgAssists: number
  soulsPerMin: number
  damagePerMin: number
  accuracy: number
}

export interface PlayerProfileSummary {
  accountId: number
  personaName: string
  avatarUrl: string | null
  profileUrl: string | null
  estimatedRank: string
  recentWinRate: number
  avgKda: string
  avgSoulsPerMin: number
  matchesAnalyzed: number
  recentMatches: PlayerMatchRow[]
  heroBreakdown: PlayerHeroStatRow[]
}

export interface LeaderboardEntry {
  rank: number
  accountName: string
  accountId: number | null
  topHeroes: Array<{ id: number; name: string; iconUrl: string | null }>
}

export interface RankDistributionBucket {
  tier: number
  name: string
  color: string
  players: number
  sharePct: number
}

interface MemoryCacheEntry<T> {
  expiresAt: number
  value: T
}

const memCache = new Map<string, MemoryCacheEntry<unknown>>()

async function cachedFetchJson<T>(
  cacheKey: string,
  url: string,
  ttlMs: number,
  timeoutMs = 7500,
): Promise<T> {
  fs.mkdirSync(TRACKER_CACHE_DIR, { recursive: true })
  const now = Date.now()
  const mem = memCache.get(cacheKey) as MemoryCacheEntry<T> | undefined
  if (mem && mem.expiresAt > now) {
    return mem.value
  }

  const diskFile = path.join(
    TRACKER_CACHE_DIR,
    `${cacheKey.replace(/[^a-z0-9_-]/gi, '_')}.json`,
  )
  if (fs.existsSync(diskFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(diskFile, 'utf8')) as {
        savedAt: number
        data: T
      }
      if (now - parsed.savedAt < ttlMs) {
        memCache.set(cacheKey, { expiresAt: parsed.savedAt + ttlMs, value: parsed.data })
        return parsed.data
      }
    } catch {
      // ignore stale disk cache
    }
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    clearTimeout(timer)
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
    const data = (await res.json()) as T
    memCache.set(cacheKey, { expiresAt: now + ttlMs, value: data })
    try {
      fs.writeFileSync(diskFile, JSON.stringify({ savedAt: now, data }), 'utf8')
    } catch {
      // ignore disk write issue
    }
    return data
  } catch (err) {
    // Serve stale disk cache if network fails
    if (fs.existsSync(diskFile)) {
      const parsed = JSON.parse(fs.readFileSync(diskFile, 'utf8')) as { data: T }
      return parsed.data
    }
    throw err
  }
}

const DEFAULT_RANKS: RankTierInfo[] = [
  { tier: 0, name: 'Obscurus', color: '#52525b' },
  { tier: 1, name: 'Initiate', color: '#8c5a32' },
  { tier: 2, name: 'Seeker', color: '#7c8a99' },
  { tier: 3, name: 'Alchemist', color: '#4f9d69' },
  { tier: 4, name: 'Arcanist', color: '#3b82f6' },
  { tier: 5, name: 'Ritualist', color: '#14b8a6' },
  { tier: 6, name: 'Emissary', color: '#eab308' },
  { tier: 7, name: 'Archon', color: '#f97316' },
  { tier: 8, name: 'Oracle', color: '#ef4444' },
  { tier: 9, name: 'Phantom', color: '#cbd5e1' },
  { tier: 10, name: 'Ascendant', color: '#f59e0b' },
  { tier: 11, name: 'Eternus', color: '#10b981' },
]

export async function getAssetsMap(): Promise<{
  heroes: Map<number, HeroAssetInfo>
  items: Map<number, ItemAssetInfo>
  ranks: Map<number, RankTierInfo>
}> {
  const TTL_24H = 1000 * 60 * 60 * 24
  const heroes = new Map<number, HeroAssetInfo>()
  const items = new Map<number, ItemAssetInfo>()
  const ranks = new Map<number, RankTierInfo>(
    DEFAULT_RANKS.map((r) => [r.tier, r]),
  )

  try {
    const rawHeroes = await cachedFetchJson<Array<Record<string, unknown>>>(
      'assets_heroes',
      `${DEADLOCK_API}/v1/assets/heroes`,
      TTL_24H,
    )
    for (const h of rawHeroes) {
      if (h.disabled === true || h.player_selectable === false) continue
      const imgs = (h.images ?? {}) as Record<string, string>
      heroes.set(Number(h.id), {
        id: Number(h.id),
        name: String(h.name ?? `Hero #${h.id}`),
        iconUrl: imgs.icon_image_small_webp || imgs.icon_image_small || null,
        cardUrl: imgs.icon_hero_card_webp || imgs.icon_hero_card || null,
      })
    }
  } catch {
    // fallback empty map handled gracefully
  }

  try {
    const rawItems = await cachedFetchJson<Array<Record<string, unknown>>>(
      'assets_items',
      `${DEADLOCK_API}/v1/assets/items`,
      TTL_24H,
    )
    for (const it of rawItems) {
      const type = String(it.type ?? '')
      if (type !== 'upgrade' && type !== 'ability') continue
      const rawSlot = String(it.item_slot_type ?? 'ability').toLowerCase()
      const slot: ItemAssetInfo['slot'] =
        type === 'ability'
          ? 'ability'
          : rawSlot.includes('weapon')
            ? 'weapon'
            : rawSlot.includes('vitality') || rawSlot.includes('armor')
              ? 'vitality'
              : 'spirit'

      items.set(Number(it.id), {
        id: Number(it.id),
        name: String(it.name ?? `Item #${it.id}`),
        slot,
        tier: Number(it.item_tier ?? 1),
        cost: Number(it.cost ?? 800),
        imageUrl: String(it.shop_image || it.image || '') || null,
      })
    }
  } catch {
    // ignore
  }

  try {
    const rawRanks = await cachedFetchJson<Array<Record<string, unknown>>>(
      'assets_ranks',
      `${DEADLOCK_API}/v1/assets/ranks`,
      TTL_24H,
    )
    for (const r of rawRanks) {
      const tier = Number(r.tier ?? 0)
      ranks.set(tier, {
        tier,
        name: String(r.name ?? DEFAULT_RANKS[tier]?.name ?? `Tier ${tier}`),
        color: String(r.color ?? DEFAULT_RANKS[tier]?.color ?? '#e5ce9e'),
      })
    }
  } catch {
    // use DEFAULT_RANKS
  }

  return { heroes, items, ranks }
}

export function formatBadgeToRank(
  badge: number | null | undefined,
  ranks: Map<number, RankTierInfo>,
): string {
  if (!badge || badge <= 0) return 'Unranked'
  const tier = Math.floor(badge / 10)
  const sub = badge % 10
  const info = ranks.get(tier)
  const numerals = ['', 'I', 'II', 'III', 'IV', 'V', 'VI']
  const rom = numerals[sub] || (sub > 0 ? String(sub) : '')
  return info ? `${info.name}${rom ? ` ${rom}` : ''}` : `Rank ${badge}`
}

function assignTierFromScore(
  winRate: number,
  pickRate: number,
): 'S+' | 'S' | 'A' | 'B' | 'C' {
  // Composite Tracklock-style meta score centered around 50% WR + popularity weight
  const score = winRate + Math.min(pickRate * 0.08, 2.2)
  if (winRate >= 53.2 || score >= 54.4) return 'S+'
  if (winRate >= 51.4 || score >= 52.5) return 'S'
  if (winRate >= 49.4) return 'A'
  if (winRate >= 47.2) return 'B'
  return 'C'
}

export async function getHeroMeta(forceRefresh = false): Promise<HeroMetaRow[]> {
  const { heroes } = await getAssetsMap()
  const ttl = forceRefresh ? 0 : 1000 * 60 * 20
  const stats = await cachedFetchJson<Array<Record<string, number>>>(
    'analytics_hero_stats',
    `${DEADLOCK_API}/v1/analytics/hero-stats`,
    ttl,
  )

  // Total matches across all heroes (12 heroes per match -> divide sum by 6 for match pick denominator)
  const totalHeroPicks = stats.reduce((acc, s) => acc + Number(s.matches || 0), 0)
  const estimatedMatches = Math.max(1, totalHeroPicks / 12)

  const rows: HeroMetaRow[] = []
  for (const s of stats) {
    const heroId = Number(s.hero_id)
    const asset = heroes.get(heroId)
    if (!asset) continue
    const matches = Number(s.matches || 0)
    if (matches < 100) continue

    const wins = Number(s.wins || 0)
    const winRate = Number(((wins / matches) * 100).toFixed(1))
    const pickRate = Number(
      Math.min(100, (matches / estimatedMatches) * 100).toFixed(1),
    )

    rows.push({
      heroId,
      name: asset.name,
      iconUrl: asset.iconUrl,
      cardUrl: asset.cardUrl,
      tier: assignTierFromScore(winRate, pickRate),
      winRate,
      pickRate,
      matches,
      avgKills: Number((Number(s.total_kills || 0) / matches).toFixed(1)),
      avgDeaths: Number((Number(s.total_deaths || 0) / matches).toFixed(1)),
      avgAssists: Number((Number(s.total_assists || 0) / matches).toFixed(1)),
      avgSouls: Math.round(Number(s.total_net_worth || 0) / matches),
      avgDamage: Math.round(Number(s.total_player_damage || 0) / matches),
    })
  }

  return rows.sort((a, b) => b.winRate - a.winRate)
}

export async function getGlobalItemMeta(): Promise<ItemMetaRow[]> {
  const { items } = await getAssetsMap()
  const raw = await cachedFetchJson<Array<Record<string, number>>>(
    'analytics_item_stats_global',
    `${DEADLOCK_API}/v1/analytics/item-stats`,
    1000 * 60 * 30,
  )

  const rows: ItemMetaRow[] = []
  for (const r of raw) {
    const itemId = Number(r.item_id)
    const asset = items.get(itemId)
    if (!asset || asset.slot === 'ability') continue
    const matches = Number(r.matches || 0)
    if (matches < 500) continue
    const wins = Number(r.wins || 0)

    rows.push({
      itemId,
      name: asset.name,
      slot: asset.slot,
      tier: asset.tier,
      cost: asset.cost,
      imageUrl: asset.imageUrl,
      winRate: Number(((wins / matches) * 100).toFixed(1)),
      matches,
      avgBuyTimeS: Math.round(Number(r.avg_buy_time_s || 0)),
    })
  }

  return rows.sort((a, b) => b.winRate - a.winRate)
}

export async function getHeroDossier(heroId: number): Promise<HeroDossier | null> {
  const [{ heroes, items }, metaList] = await Promise.all([
    getAssetsMap(),
    getHeroMeta(),
  ])
  const hero = metaList.find((h) => h.heroId === heroId)
  if (!hero) return null

  const TTL = 1000 * 60 * 30

  // Fetch hero-specific item stats, ability order, synergies, and counters concurrently
  const [heroItemsRaw, abilityRaw, synergiesRaw, countersRaw] = await Promise.all([
    cachedFetchJson<Array<Record<string, number>>>(
      `hero_items_${heroId}`,
      `${DEADLOCK_API}/v1/analytics/item-stats?hero_id=${heroId}`,
      TTL,
    ).catch(() => []),
    cachedFetchJson<
      Array<{
        abilities: number[]
        wins: number
        matches: number
      }>
    >(
      `hero_abilities_${heroId}`,
      `${DEADLOCK_API}/v1/analytics/ability-order-stats?hero_id=${heroId}`,
      TTL,
    ).catch(() => []),
    cachedFetchJson<Array<Record<string, number>>>(
      'hero_synergies_all',
      `${DEADLOCK_API}/v1/analytics/hero-synergy-stats`,
      TTL,
    ).catch(() => []),
    cachedFetchJson<Array<Record<string, number>>>(
      'hero_counters_all',
      `${DEADLOCK_API}/v1/analytics/hero-counter-stats`,
      TTL,
    ).catch(() => []),
  ])

  const parsedItems: ItemMetaRow[] = []
  const maxMatches = Math.max(1, ...heroItemsRaw.map((x) => Number(x.matches || 0)))
  const minThreshold = Math.max(50, maxMatches * 0.04)

  for (const r of heroItemsRaw) {
    const asset = items.get(Number(r.item_id))
    if (!asset || asset.slot === 'ability') continue
    const matches = Number(r.matches || 0)
    if (matches < minThreshold) continue
    parsedItems.push({
      itemId: asset.id,
      name: asset.name,
      slot: asset.slot,
      tier: asset.tier,
      cost: asset.cost,
      imageUrl: asset.imageUrl,
      winRate: Number(((Number(r.wins || 0) / matches) * 100).toFixed(1)),
      matches,
      avgBuyTimeS: Math.round(Number(r.avg_buy_time_s || 0)),
    })
  }
  parsedItems.sort((a, b) => b.winRate - a.winRate)

  const topOrder = [...abilityRaw].sort((a, b) => b.matches - a.matches)[0]
  const abilityOrder = (topOrder?.abilities ?? []).slice(0, 12).map((abId) => {
    const asset = items.get(Number(abId))
    return {
      id: Number(abId),
      name: asset?.name ?? `Skill`,
      imageUrl: asset?.imageUrl ?? null,
    }
  })

  // Synergies involving heroId
  const synergies: HeroMatchupRow[] = []
  for (const s of synergiesRaw) {
    const h1 = Number(s.hero_id1)
    const h2 = Number(s.hero_id2)
    if (h1 !== heroId && h2 !== heroId) continue
    const allyId = h1 === heroId ? h2 : h1
    const ally = heroes.get(allyId)
    const matches = Number(s.matches_played || 0)
    if (!ally || matches < 250) continue
    synergies.push({
      heroId: allyId,
      heroName: ally.name,
      iconUrl: ally.iconUrl,
      winRate: Number(((Number(s.wins || 0) / matches) * 100).toFixed(1)),
      matches,
    })
  }
  synergies.sort((a, b) => b.winRate - a.winRate)

  // Counters against heroId (where hero_id == heroId and hero's winrate against enemy_hero_id is lowest)
  const counters: HeroMatchupRow[] = []
  for (const c of countersRaw) {
    if (Number(c.hero_id) !== heroId) continue
    const enemyId = Number(c.enemy_hero_id)
    const enemy = heroes.get(enemyId)
    const matches = Number(c.matches_played || 0)
    if (!enemy || matches < 250) continue
    const heroWinRateVsEnemy = (Number(c.wins || 0) / matches) * 100
    counters.push({
      heroId: enemyId,
      heroName: enemy.name,
      iconUrl: enemy.iconUrl,
      // Enemy's winrate against this hero
      winRate: Number((100 - heroWinRateVsEnemy).toFixed(1)),
      matches,
    })
  }
  counters.sort((a, b) => b.winRate - a.winRate)

  return {
    hero,
    topItems: {
      weapon: parsedItems.filter((i) => i.slot === 'weapon').slice(0, 6),
      vitality: parsedItems.filter((i) => i.slot === 'vitality').slice(0, 6),
      spirit: parsedItems.filter((i) => i.slot === 'spirit').slice(0, 6),
    },
    abilityOrder,
    abilityOrderWinRate: topOrder?.matches
      ? Number(((topOrder.wins / topOrder.matches) * 100).toFixed(1))
      : hero.winRate,
    abilityOrderMatches: topOrder?.matches ?? 0,
    bestSynergies: synergies.slice(0, 5),
    countersAgainstHero: counters.slice(0, 5),
  }
}

const STEAM64_BASE = 76561197960265728n

export function normalizeAccountIdInput(raw: string): number | null {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return null
  try {
    const big = BigInt(trimmed)
    if (big > STEAM64_BASE) {
      return Number(big - STEAM64_BASE)
    }
    return Number(big)
  } catch {
    return null
  }
}

export async function searchPlayers(query: string): Promise<PlayerSearchHit[]> {
  const { ranks } = await getAssetsMap()
  const q = query.trim()
  if (!q) return []

  const directId = normalizeAccountIdInput(q)
  if (directId) {
    try {
      const profiles = await cachedFetchJson<Array<Record<string, unknown>>>(
        `steam_profile_${directId}`,
        `${DEADLOCK_API}/v1/players/steam?account_ids=${directId}`,
        1000 * 60 * 10,
      )
      const p = profiles[0]
      if (p) {
        const badge = p.last_team_avg_badge ? Number(p.last_team_avg_badge) : null
        return [
          {
            accountId: directId,
            personaName: String(p.personaname ?? `Player #${directId}`),
            avatarUrl: String(p.avatarmedium || p.avatar || '') || null,
            countryCode: p.countrycode ? String(p.countrycode) : null,
            matchesLast30d: Number(p.matches_played_last_30d ?? 0),
            badge,
            rankLabel: formatBadgeToRank(badge, ranks),
          },
        ]
      }
    } catch {
      // still return numeric account ID hit so match-history works directly
    }
    return [
      {
        accountId: directId,
        personaName: `Account #${directId}`,
        avatarUrl: null,
        countryCode: null,
        matchesLast30d: 0,
        badge: null,
        rankLabel: 'Lookup by ID',
      },
    ]
  }

  const hits = await cachedFetchJson<Array<Record<string, unknown>>>(
    `steam_search_${q.toLowerCase()}`,
    `${DEADLOCK_API}/v1/players/steam-search?search_query=${encodeURIComponent(q)}`,
    1000 * 60 * 5,
  )

  return hits.slice(0, 12).map((p) => {
    const badge = p.last_team_avg_badge ? Number(p.last_team_avg_badge) : null
    return {
      accountId: Number(p.account_id),
      personaName: String(p.personaname ?? `Account #${p.account_id}`),
      avatarUrl: String(p.avatarmedium || p.avatar || '') || null,
      countryCode: p.countrycode ? String(p.countrycode) : null,
      matchesLast30d: Number(p.matches_played_last_30d ?? 0),
      badge,
      rankLabel: formatBadgeToRank(badge, ranks),
    }
  })
}

export async function getPlayerProfile(accountId: number): Promise<PlayerProfileSummary> {
  const { heroes, ranks } = await getAssetsMap()
  const TTL = 1000 * 60 * 5

  const [steamProfiles, historyRaw, heroStatsRaw] = await Promise.all([
    cachedFetchJson<Array<Record<string, unknown>>>(
      `steam_profile_${accountId}`,
      `${DEADLOCK_API}/v1/players/steam?account_ids=${accountId}`,
      TTL,
    ).catch(() => []),
    cachedFetchJson<Array<Record<string, number>>>(
      `player_history_${accountId}`,
      `${DEADLOCK_API}/v1/players/${accountId}/match-history`,
      TTL,
    ).catch(() => []),
    cachedFetchJson<Array<Record<string, number>>>(
      `player_heroes_${accountId}`,
      `${DEADLOCK_API}/v1/players/hero-stats?account_ids=${accountId}`,
      TTL,
    ).catch(() => []),
  ])

  const steam = steamProfiles[0] ?? {}
  const slice = historyRaw.slice(0, 25)

  const recentMatches: PlayerMatchRow[] = slice.map((m) => {
    const heroAsset = heroes.get(Number(m.hero_id))
    const dur = Math.max(60, Number(m.match_duration_s || 1800))
    const nw = Number(m.net_worth || 0)
    const won =
      m.player_match_outcome !== undefined
        ? Number(m.player_match_outcome) === 1
        : Number(m.match_result) === Number(m.player_team)
    const badge = m.ranked_display_badge ? Number(m.ranked_display_badge) : null

    return {
      matchId: Number(m.match_id),
      heroId: Number(m.hero_id),
      heroName: heroAsset?.name ?? `Hero #${m.hero_id}`,
      heroIcon: heroAsset?.iconUrl ?? null,
      won,
      kills: Number(m.player_kills || 0),
      deaths: Number(m.player_deaths || 0),
      assists: Number(m.player_assists || 0),
      netWorth: nw,
      soulsPerMin: Math.round(nw / (dur / 60)),
      lastHits: Number(m.last_hits || 0),
      denies: Number(m.denies || 0),
      durationS: dur,
      startTime: Number(m.start_time || 0),
      badge,
      rankLabel: formatBadgeToRank(badge, ranks),
    }
  })

  const wins = recentMatches.filter((m) => m.won).length
  const count = Math.max(1, recentMatches.length)
  const avgK = (recentMatches.reduce((s, m) => s + m.kills, 0) / count).toFixed(1)
  const avgD = (recentMatches.reduce((s, m) => s + m.deaths, 0) / count).toFixed(1)
  const avgA = (recentMatches.reduce((s, m) => s + m.assists, 0) / count).toFixed(1)
  const avgSpm = Math.round(
    recentMatches.reduce((s, m) => s + m.soulsPerMin, 0) / count,
  )

  const latestBadge =
    recentMatches.find((m) => m.badge && m.badge > 0)?.badge ??
    (steam.last_team_avg_badge ? Number(steam.last_team_avg_badge) : null)

  const heroBreakdown: PlayerHeroStatRow[] = heroStatsRaw
    .map((hs) => {
      const heroId = Number(hs.hero_id)
      const asset = heroes.get(heroId)
      const mp = Math.max(1, Number(hs.matches_played || 0))
      const w = Number(hs.wins || 0)
      const k = Number((Number(hs.kills || 0) / mp).toFixed(1))
      const d = Number((Number(hs.deaths || 0) / mp).toFixed(1))
      const a = Number((Number(hs.assists || 0) / mp).toFixed(1))
      return {
        heroId,
        heroName: asset?.name ?? `Hero #${heroId}`,
        heroIcon: asset?.iconUrl ?? null,
        matches: Number(hs.matches_played || 0),
        wins: w,
        winRate: Number(((w / mp) * 100).toFixed(1)),
        kda: `${k} / ${d} / ${a}`,
        avgKills: k,
        avgDeaths: d,
        avgAssists: a,
        soulsPerMin: Math.round(Number(hs.networth_per_min || 0)),
        damagePerMin: Math.round(Number(hs.damage_per_min || 0)),
        accuracy: Number((Number(hs.accuracy || 0) * 100).toFixed(1)),
      }
    })
    .filter((h) => h.matches > 0)
    .sort((a, b) => b.matches - a.matches)
    .slice(0, 16)

  return {
    accountId,
    personaName: String(steam.personaname ?? `Player #${accountId}`),
    avatarUrl: String(steam.avatarfull || steam.avatarmedium || '') || null,
    profileUrl: steam.profileurl ? String(steam.profileurl) : null,
    estimatedRank: formatBadgeToRank(latestBadge, ranks),
    recentWinRate: recentMatches.length
      ? Number(((wins / recentMatches.length) * 100).toFixed(1))
      : 0,
    avgKda: `${avgK} / ${avgD} / ${avgA}`,
    avgSoulsPerMin: recentMatches.length ? avgSpm : 0,
    matchesAnalyzed: recentMatches.length,
    recentMatches,
    heroBreakdown,
  }
}

export async function getLeaderboardAndDistribution(
  region = 'NAmerica',
  heroId?: number,
): Promise<{
  entries: LeaderboardEntry[]
  distribution: RankDistributionBucket[]
}> {
  const { heroes, ranks } = await getAssetsMap()
  const validRegions = ['NAmerica', 'Europe', 'Asia', 'SAmerica', 'Oceania']
  const safeRegion = validRegions.includes(region) ? region : 'NAmerica'

  const lbUrl = heroId
    ? `${DEADLOCK_API}/v1/leaderboard/${safeRegion}/${heroId}`
    : `${DEADLOCK_API}/v1/leaderboard/${safeRegion}`

  const [lbRaw, distRaw] = await Promise.all([
    cachedFetchJson<{
      entries?: Array<{
        rank: number
        account_name: string
        possible_account_ids?: number[]
        top_hero_ids?: number[]
      }>
    }>(`lb_${safeRegion}_${heroId || 'all'}`, lbUrl, 1000 * 60 * 15).catch(() => ({
      entries: [],
    })),
    cachedFetchJson<Array<{ badge_level: number; unique_players: number }>>(
      'badge_distribution',
      `${DEADLOCK_API}/v1/analytics/badge-distribution`,
      1000 * 60 * 60,
    ).catch(() => []),
  ])

  const entries: LeaderboardEntry[] = (lbRaw.entries ?? []).slice(0, 50).map((e) => ({
    rank: Number(e.rank),
    accountName: String(e.account_name || 'Hidden Player'),
    accountId: e.possible_account_ids?.[0] ?? null,
    topHeroes: (e.top_hero_ids ?? []).slice(0, 3).map((hid) => {
      const h = heroes.get(Number(hid))
      return {
        id: Number(hid),
        name: h?.name ?? `#${hid}`,
        iconUrl: h?.iconUrl ?? null,
      }
    }),
  }))

  // Group subranks (badge_level = tier*10 + subrank) into major tiers 1..11
  const byTier = new Map<number, number>()
  let totalPlayers = 0
  for (const row of distRaw) {
    const tier = Math.floor(Number(row.badge_level) / 10)
    if (tier < 1 || tier > 11) continue
    const count = Number(row.unique_players || 0)
    byTier.set(tier, (byTier.get(tier) ?? 0) + count)
    totalPlayers += count
  }

  const distribution: RankDistributionBucket[] = []
  for (let t = 1; t <= 11; t++) {
    const info = ranks.get(t) ?? DEFAULT_RANKS[t]
    const players = byTier.get(t) ?? 0
    distribution.push({
      tier: t,
      name: info.name,
      color: info.color,
      players,
      sharePct:
        totalPlayers > 0 ? Number(((players / totalPlayers) * 100).toFixed(1)) : 0,
    })
  }

  return { entries, distribution }
}

export interface PatchNoteItem {
  id: string
  title: string
  dateUnix: number
  dateFormatted: string
  url: string
  bullets: string[]
  summary: string
}

export interface NewsHeadlineItem {
  id: string
  title: string
  source: string
  dateUnix: number
  dateFormatted: string
  url: string
  excerpt: string
}

export interface ProPickBanRow {
  heroId: number
  heroName: string
  iconUrl: string | null
  proBanRate: number
  overallBanRate: number
  proPickRate: number
  overallPickRate: number
  winRate: number
  bans: number
  matches: number
}

export interface DispatchPayload {
  patchNotes: PatchNoteItem[]
  newsItems: NewsHeadlineItem[]
  topProBans: ProPickBanRow[]
  topPicks: ProPickBanRow[]
  fetchedAt: string
}

function cleanSteamContentToBullets(raw: string): {
  bullets: string[]
  summary: string
} {
  const decoded = raw
    .replace(/\[list\]|\[\/list\]/gi, '\n')
    .replace(/\[\*\]/g, '\n- ')
    .replace(/\[h[123]\](.*?)\[\/h[123]\]/gi, '\n$1:\n')
    .replace(/\[b\](.*?)\[\/b\]/gi, '$1')
    .replace(/\[i\](.*?)\[\/i\]/gi, '$1')
    .replace(/\[url=.*?\](.*?)\[\/url\]/gi, '$1')
    .replace(/\[.*?\]/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\\-/g, '\n- ')
    .replace(/-\s+(?=[A-Z0-9[])/g, '\n- ')

  const lines = decoded
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const bullets: string[] = []
  for (const line of lines) {
    if (line.startsWith('-') || line.startsWith('•')) {
      const cleaned = line.replace(/^[-•]\s*/, '').trim()
      if (cleaned.length > 4) bullets.push(cleaned)
    } else if (bullets.length === 0 && line.includes('-') && line.length > 35) {
      // Split inline `- Hero: ... - Hero: ...` Steam patch lines
      const splitInline = line
        .split(/(?:^|(?<=\S))\s*-\s+(?=[A-Z0-9[])/)
        .map((s) => s.trim())
        .filter((s) => s.length > 5)
      if (splitInline.length > 1) {
        bullets.push(...splitInline)
      } else {
        bullets.push(line)
      }
    } else if (line.length > 12) {
      bullets.push(line)
    }
  }

  const summary =
    bullets[0]?.slice(0, 200) ||
    lines.join(' ').slice(0, 200) ||
    'Official Deadlock update.'
  return { bullets: bullets.slice(0, 18), summary }
}

function formatEditorialDate(unixSec: number): string {
  return new Date(unixSec * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export async function getDispatchFeed(forceRefresh = false): Promise<DispatchPayload> {
  const [{ heroes }, metaRows] = await Promise.all([
    getAssetsMap(),
    getHeroMeta(forceRefresh),
  ])
  const ttl = forceRefresh ? 0 : 1000 * 60 * 15

  const [
    steamPatchesRaw,
    steamNewsRaw,
    proBansRaw,
    allBansRaw,
    proStatsRaw,
  ] = await Promise.all([
    cachedFetchJson<{
      appnews?: {
        newsitems?: Array<{
          gid: string
          title: string
          date: number
          url: string
          contents: string
        }>
      }
    }>(
      'steam_official_patches',
      'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1422450&feeds=steam_community_announcements&count=8&maxlength=0',
      ttl,
    ).catch(() => ({ appnews: { newsitems: [] } })),
    cachedFetchJson<{
      appnews?: {
        newsitems?: Array<{
          gid: string
          title: string
          date: number
          url: string
          feedlabel: string
          feedname: string
          contents: string
        }>
      }
    }>(
      'steam_press_news',
      'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1422450&count=18&maxlength=420',
      ttl,
    ).catch(() => ({ appnews: { newsitems: [] } })),
    cachedFetchJson<Array<{ hero_id: number; bans: number; matches: number }>>(
      'analytics_pro_bans',
      `${DEADLOCK_API}/v1/analytics/hero-ban-stats?min_average_badge=101`,
      ttl,
    ).catch(() => []),
    cachedFetchJson<Array<{ hero_id: number; bans: number; matches: number }>>(
      'analytics_all_bans',
      `${DEADLOCK_API}/v1/analytics/hero-ban-stats`,
      ttl,
    ).catch(() => []),
    cachedFetchJson<Array<{ hero_id: number; wins: number; matches: number }>>(
      'analytics_pro_picks',
      `${DEADLOCK_API}/v1/analytics/hero-stats?min_average_badge=101`,
      ttl,
    ).catch(() => []),
  ])

  const patchNotes: PatchNoteItem[] = (steamPatchesRaw.appnews?.newsitems ?? []).map(
    (item) => {
      const { bullets, summary } = cleanSteamContentToBullets(item.contents || '')
      return {
        id: String(item.gid),
        title: String(item.title || 'Deadlock Update'),
        dateUnix: Number(item.date || 0),
        dateFormatted: formatEditorialDate(Number(item.date || Date.now() / 1000)),
        url: String(item.url || 'https://store.steampowered.com/news/app/1422450'),
        bullets,
        summary,
      }
    },
  )

  const newsItems: NewsHeadlineItem[] = (steamNewsRaw.appnews?.newsitems ?? [])
    .filter((n) => n.feedname !== 'steam_community_announcements')
    .slice(0, 10)
    .map((n) => {
      const cleanExcerpt = String(n.contents || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\[.*?\]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      return {
        id: String(n.gid),
        title: String(n.title),
        source: String(n.feedlabel || 'Press Wire'),
        dateUnix: Number(n.date || 0),
        dateFormatted: formatEditorialDate(Number(n.date || Date.now() / 1000)),
        url: String(n.url),
        excerpt: cleanExcerpt.slice(0, 220),
      }
    })

  // Map Pro Ban rates & Pro Pick rates
  const allBanMap = new Map<number, { bans: number; matches: number }>()
  for (const b of allBansRaw) {
    allBanMap.set(Number(b.hero_id), {
      bans: Number(b.bans || 0),
      matches: Math.max(1, Number(b.matches || 1)),
    })
  }

  const proBanMap = new Map<number, { bans: number; matches: number }>()
  for (const b of proBansRaw) {
    proBanMap.set(Number(b.hero_id), {
      bans: Number(b.bans || 0),
      matches: Math.max(1, Number(b.matches || 1)),
    })
  }

  const totalProPicks = proStatsRaw.reduce((s, r) => s + Number(r.matches || 0), 0)
  const estProMatches = Math.max(1, totalProPicks / 12)
  const proPickMap = new Map<number, number>()
  for (const p of proStatsRaw) {
    proPickMap.set(
      Number(p.hero_id),
      Number(Math.min(100, (Number(p.matches || 0) / estProMatches) * 100).toFixed(1)),
    )
  }

  const metaByHero = new Map(metaRows.map((m) => [m.heroId, m]))

  const combinedRows: ProPickBanRow[] = []
  for (const [heroId, asset] of heroes.entries()) {
    const meta = metaByHero.get(heroId)
    if (!meta) continue
    const pb = proBanMap.get(heroId)
    const ab = allBanMap.get(heroId)
    const proBanRate = pb ? Number(((pb.bans / pb.matches) * 100).toFixed(1)) : 0
    const overallBanRate = ab ? Number(((ab.bans / ab.matches) * 100).toFixed(1)) : 0
    const proPickRate = proPickMap.get(heroId) ?? meta.pickRate

    combinedRows.push({
      heroId,
      heroName: asset.name,
      iconUrl: asset.iconUrl,
      proBanRate,
      overallBanRate,
      proPickRate,
      overallPickRate: meta.pickRate,
      winRate: meta.winRate,
      bans: pb?.bans ?? ab?.bans ?? 0,
      matches: pb?.matches ?? meta.matches,
    })
  }

  const topProBans = [...combinedRows]
    .sort((a, b) => b.proBanRate - a.proBanRate || b.overallBanRate - a.overallBanRate)
    .slice(0, 12)

  const topPicks = [...combinedRows]
    .sort((a, b) => b.proPickRate - a.proPickRate || b.overallPickRate - a.overallPickRate)
    .slice(0, 12)

  return {
    patchNotes,
    newsItems,
    topProBans,
    topPicks,
    fetchedAt: new Date().toISOString(),
  }
}

export interface UpstreamFeedStatus {
  name: string
  host: string
  ok: boolean
  latencyMs: number
  detail: string
}

export async function getLiveApiTelemetry(): Promise<{
  allHealthy: boolean
  checkedAt: string
  feeds: UpstreamFeedStatus[]
}> {
  async function probe(
    name: string,
    host: string,
    url: string,
    summarize: (data: unknown) => string,
  ): Promise<UpstreamFeedStatus> {
    const t0 = Date.now()
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 5500)
      const res = await fetch(url, { signal: controller.signal })
      clearTimeout(timer)
      const latencyMs = Date.now() - t0
      if (!res.ok) {
        return { name, host, ok: false, latencyMs, detail: `HTTP ${res.status}` }
      }
      const data = await res.json()
      return { name, host, ok: true, latencyMs, detail: summarize(data) }
    } catch (err) {
      return {
        name,
        host,
        ok: false,
        latencyMs: Date.now() - t0,
        detail: err instanceof Error ? err.message : 'unreachable',
      }
    }
  }

  const feeds = await Promise.all([
    probe(
      'Deadlock Mods Catalog',
      'api.deadlockmods.app',
      'https://api.deadlockmods.app/api/v2/mods',
      (d) => `${Array.isArray(d) ? d.length : 0} live mods`,
    ),
    probe(
      'Tracklock / Deadlock Analytics',
      'api.deadlock-api.com',
      'https://api.deadlock-api.com/v1/analytics/hero-stats',
      (d) => `${Array.isArray(d) ? d.length : 0} hero stat buckets`,
    ),
    probe(
      'Valve Steam Patch & News Wire',
      'api.steampowered.com',
      'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1422450&count=5',
      (d) => {
        const items = (d as { appnews?: { newsitems?: unknown[] } })?.appnews
          ?.newsitems
        return `${items?.length ?? 0} live dispatches`
      },
    ),
  ])

  return {
    allHealthy: feeds.every((f) => f.ok),
    checkedAt: new Date().toISOString(),
    feeds,
  }
}
