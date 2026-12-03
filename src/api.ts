import type {
  AppPayload,
  CatalogMod,
  CrosshairConfig,
  DispatchPayload,
  HeroDossier,
  HeroMetaRow,
  ItemMetaRow,
  LeaderboardEntry,
  ModDownloadEntry,
  ModProfile,
  PlayerProfileSummary,
  PlayerSearchHit,
  RankDistributionBucket,
  SavedPlayerRef,
  ShellState,
  UpstreamTelemetry,
} from './types'

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers || {}),
    },
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`)
  }
  return data as T
}

export const api = {
  getState: () => requestJson<AppPayload>('/api/state'),

  getUpstreamHealth: () => requestJson<UpstreamTelemetry>('/api/health/upstream'),

  updateSettings: (patch: Partial<ShellState>) =>
    requestJson<AppPayload>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  syncAddons: () =>
    requestJson<AppPayload & { deployedCount: number }>('/api/sync', {
      method: 'POST',
    }),

  setGameinfoMode: (mode: 'modded' | 'vanilla') =>
    requestJson<AppPayload>('/api/gameinfo/mode', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),

  getRawConfigs: () =>
    requestJson<{
      gameinfoPath: string
      gameinfo: string
      autoexecPath: string
      autoexec: string
    }>('/api/gameinfo/raw'),

  saveRawGameinfo: (content: string) =>
    requestJson<AppPayload>('/api/gameinfo/raw', {
      method: 'PUT',
      body: JSON.stringify({ content }),
    }),

  backupGameinfo: () =>
    requestJson<AppPayload>('/api/gameinfo/backup', { method: 'POST' }),

  restoreGameinfo: () =>
    requestJson<AppPayload>('/api/gameinfo/restore', { method: 'POST' }),

  clearAddons: () =>
    requestJson<AppPayload>('/api/addons/clear', { method: 'POST' }),

  importUnmanaged: () =>
    requestJson<AppPayload>('/api/addons/import-unmanaged', { method: 'POST' }),

  createProfile: (name: string, description: string, cloneFromId?: string) =>
    requestJson<AppPayload & { profile: ModProfile }>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify({ name, description, cloneFromId }),
    }),

  importProfile: (profile: Partial<ModProfile>) =>
    requestJson<AppPayload & { profile: ModProfile }>('/api/profiles/import', {
      method: 'POST',
      body: JSON.stringify({ profile }),
    }),

  activateProfile: (profileId: string) =>
    requestJson<AppPayload>(`/api/profiles/${encodeURIComponent(profileId)}/activate`, {
      method: 'POST',
    }),

  deleteProfile: (profileId: string) =>
    requestJson<AppPayload>(`/api/profiles/${encodeURIComponent(profileId)}`, {
      method: 'DELETE',
    }),

  toggleMod: (modId: string, enabled?: boolean) =>
    requestJson<AppPayload>(`/api/mods/${encodeURIComponent(modId)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),

  reorderMods: (loadOrder: string[]) =>
    requestJson<AppPayload>('/api/mods/reorder', {
      method: 'POST',
      body: JSON.stringify({ loadOrder }),
    }),

  uninstallMod: (modId: string) =>
    requestJson<AppPayload>(`/api/mods/${encodeURIComponent(modId)}`, {
      method: 'DELETE',
    }),

  uploadLocalMod: (
    file: File,
    meta: { name?: string; author?: string; category?: string; hero?: string },
  ) => {
    const form = new FormData()
    form.append('file', file)
    if (meta.name) form.append('name', meta.name)
    if (meta.author) form.append('author', meta.author)
    if (meta.category) form.append('category', meta.category)
    if (meta.hero) form.append('hero', meta.hero)
    return requestJson<AppPayload>('/api/mods/upload', {
      method: 'POST',
      body: form,
    })
  },

  getCatalog: (refresh = false) =>
    requestJson<{ mods: CatalogMod[]; source: 'live' | 'cache' | 'fallback' }>(
      `/api/catalog${refresh ? '?refresh=1' : ''}`,
    ),

  getModDownloads: (remoteId: string) =>
    requestJson<{ downloads: ModDownloadEntry[] }>(
      `/api/catalog/${encodeURIComponent(remoteId)}/downloads`,
    ),

  installCatalogMod: (mod: CatalogMod, mode: 'real' | 'stub' = 'real') =>
    requestJson<AppPayload>('/api/catalog/install', {
      method: 'POST',
      body: JSON.stringify({ mod, mode }),
    }),

  saveCrosshair: (crosshair: CrosshairConfig, writeAutoexec = false) =>
    requestJson<AppPayload & { autoexecContent?: string }>('/api/crosshair/save', {
      method: 'POST',
      body: JSON.stringify({ crosshair, writeAutoexec }),
    }),

  getDispatch: (refresh = false) =>
    requestJson<DispatchPayload>(
      `/api/tracker/dispatch${refresh ? '?refresh=1' : ''}`,
    ),

  getHeroMeta: (refresh = false) =>
    requestJson<{ heroes: HeroMetaRow[] }>(
      `/api/tracker/heroes${refresh ? '?refresh=1' : ''}`,
    ),

  getHeroDossier: (heroId: number) =>
    requestJson<HeroDossier>(`/api/tracker/heroes/${heroId}`),

  getItemMeta: () => requestJson<{ items: ItemMetaRow[] }>('/api/tracker/items'),

  searchPlayers: (q: string) =>
    requestJson<{ hits: PlayerSearchHit[] }>(
      `/api/tracker/players/search?q=${encodeURIComponent(q)}`,
    ),

  getPlayerProfile: (accountId: number) =>
    requestJson<{ profile: PlayerProfileSummary }>(`/api/tracker/players/${accountId}`),

  getLeaderboard: (region = 'NAmerica', heroId?: number) =>
    requestJson<{
      entries: LeaderboardEntry[]
      distribution: RankDistributionBucket[]
    }>(
      `/api/tracker/leaderboard?region=${encodeURIComponent(region)}${heroId ? `&heroId=${heroId}` : ''}`,
    ),

  pinAccount: (account: SavedPlayerRef | null) =>
    requestJson<AppPayload>('/api/tracker/pin', {
      method: 'POST',
      body: JSON.stringify({ account }),
    }),

  saveWatchlistPlayer: (player: SavedPlayerRef) =>
    requestJson<AppPayload>('/api/tracker/watchlist', {
      method: 'POST',
      body: JSON.stringify(player),
    }),

  removeWatchlistPlayer: (accountId: number) =>
    requestJson<AppPayload>(`/api/tracker/watchlist/${accountId}`, {
      method: 'DELETE',
    }),

  saveHeroNote: (
    heroName: string,
    matchupNotes: string,
    customBuildItems: string,
  ) =>
    requestJson<AppPayload>(`/api/tracker/hero-notes/${encodeURIComponent(heroName)}`, {
      method: 'PUT',
      body: JSON.stringify({ matchupNotes, customBuildItems }),
    }),
}
