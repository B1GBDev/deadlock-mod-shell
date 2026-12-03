export type NavSection =
  | 'dashboard'
  | 'dispatch'
  | 'player'
  | 'heroes'
  | 'items'
  | 'leaderboards'
  | 'timers'
  | 'store'
  | 'library'
  | 'skins'
  | 'crosshairs'
  | 'themes'
  | 'settings'

export interface InstalledMod {
  id: string
  remoteId?: string
  name: string
  author: string
  category: string
  hero?: string | null
  version: string
  description: string
  imageUrl?: string | null
  remoteUrl?: string | null
  vpkFiles: string[]
  sizeBytes: number
  installedAt: string
  source: 'store' | 'Simulated' | 'local' | 'unmanaged-import'
}

export interface ModProfile {
  id: string
  name: string
  description: string
  enabledModIds: string[]
  loadOrder: string[]
  heroSkinMap: Record<string, string>
  createdAt: string
}

export interface CrosshairConfig {
  color: { r: number; g: number; b: number }
  pipBorder: boolean
  pipGapStatic: boolean
  pipOpacity: number
  width: number
  height: number
  gap: number
  dotOpacity: number
  dotOutlineOpacity: number
}

export interface ThemePreset {
  id: string
  name: string
  tagline: string
  swatchBg: string
  swatchAccent: string
  vars: Record<string, string>
  backdropGradient?: string
}

export interface CustomThemeTokens {
  id: string
  name: string
  vars: Record<string, string>
}

export interface SavedPlayerRef {
  accountId: number
  personaName: string
  avatarUrl?: string | null
  note?: string
}

export interface HeroNoteEntry {
  matchupNotes: string
  customBuildItems: string
  updatedAt: string
}

export interface ShellState {
  deadlockPath: string
  useSandbox: boolean
  autoPatchOnSync: boolean
  singleSkinPerHero: boolean
  activeThemeId: string
  customThemes: CustomThemeTokens[]
  activeProfileId: string
  profiles: ModProfile[]
  installedMods: InstalledMod[]
  crosshair: CrosshairConfig
  lastSyncAt: string | null
  pinnedAccount: SavedPlayerRef | null
  watchlist: SavedPlayerRef[]
  heroNotes: Record<string, HeroNoteEntry>
}

export interface DiskStatus {
  deadlockPath: string
  citadelPath: string
  addonsPath: string
  gameinfoPath: string
  backupExists: boolean
  autoexecPath: string
  pathValid: boolean
  isSandbox: boolean
  detectedSteamPaths: string[]
  gameinfoMode: 'modded' | 'vanilla' | 'missing'
  deployedPaks: Array<{
    pakFile: string
    modId: string | null
    modName: string | null
    sizeBytes: number
    managed: boolean
  }>
  unmanagedVpks: string[]
  conflicts: string[]
}

export interface AppPayload {
  state: ShellState
  disk: DiskStatus
  ok?: boolean
  message?: string
}

export interface CatalogMod {
  id: string
  remoteId: string
  name: string
  description: string
  remoteUrl: string
  category: string
  likes: number
  downloadCount: number
  author: string
  hero: string | null
  images: string[]
  isAudio: boolean
  isNSFW: boolean
  updatedAt: string
}

export interface ModDownloadEntry {
  url: string
  size: number
  name: string
  md5Checksum?: string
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

export interface UpstreamFeedStatus {
  name: string
  host: string
  ok: boolean
  latencyMs: number
  detail: string
}

export interface UpstreamTelemetry {
  allHealthy: boolean
  checkedAt: string
  feeds: UpstreamFeedStatus[]
}
