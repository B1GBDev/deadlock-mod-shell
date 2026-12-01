export type NavSection =
  | 'dashboard'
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
