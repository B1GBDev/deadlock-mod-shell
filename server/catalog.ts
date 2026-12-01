import fs from 'node:fs'
import path from 'node:path'
import { DATA_DIR } from './modEngine.js'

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

const CACHE_FILE = path.join(DATA_DIR, 'catalog-cache.json')
const CACHE_TTL_MS = 1000 * 60 * 15 // 15 minutes
const UPSTREAM_BASE = 'https://api.deadlockmods.app/api/v2'

const FALLBACK_CATALOG: CatalogMod[] = [
  {
    id: 'mod_fb_jacket_billy',
    remoteId: '601001',
    name: 'Jacket (Billy Overhaul)',
    description:
      'Complete Hotline Miami Jacket overhaul for Billy with custom varsity textures, mask variants, and stylized bat model.',
    remoteUrl: 'https://deadlockmods.app/mods',
    category: 'Skins',
    likes: 1840,
    downloadCount: 761607,
    author: 'amperesevere',
    hero: 'Billy',
    images: [],
    isAudio: false,
    isNSFW: false,
    updatedAt: '2026-11-28T18:00:00.000Z',
  },
  {
    id: 'mod_fb_yamato_remodel',
    remoteId: '601002',
    name: 'Yamato Syndicate Remodel',
    description:
      'Reimagines Yamato with a sharper focus on her Seventh Moon criminal syndicate lore, crimson silk trim, and custom portrait.',
    remoteUrl: 'https://deadlockmods.app/skins',
    category: 'Skins',
    likes: 920,
    downloadCount: 240362,
    author: 'thiagolima13D',
    hero: 'Yamato',
    images: [],
    isAudio: false,
    isNSFW: false,
    updatedAt: '2026-11-29T12:00:00.000Z',
  },
  {
    id: 'mod_fb_holliday_remodel',
    remoteId: '601003',
    name: 'Frontier Sheriff Holliday Remodel',
    description:
      'Duster coat & brass revolver engravings for Holliday with clean cloth physics and updated ability icons.',
    remoteUrl: 'https://deadlockmods.app/skins',
    category: 'Skins',
    likes: 712,
    downloadCount: 237833,
    author: 'Kirill Senzu',
    hero: 'Holliday',
    images: [],
    isAudio: false,
    isNSFW: false,
    updatedAt: '2026-11-27T09:30:00.000Z',
  },
  {
    id: 'mod_fb_formal_wraith',
    remoteId: '601004',
    name: 'Noir Speakeasy Formal Wraith',
    description:
      'Tailored 1940s pinstripe suit, brass-tipped cards, and velvet trench coat silhouette for Wraith.',
    remoteUrl: 'https://deadlockmods.app/skins',
    category: 'Skins',
    likes: 645,
    downloadCount: 175697,
    author: 'ticoslay',
    hero: 'Wraith',
    images: [],
    isAudio: false,
    isNSFW: false,
    updatedAt: '2026-11-25T20:15:00.000Z',
  },
  {
    id: 'mod_fb_shiv_city',
    remoteId: '601005',
    name: 'Shiv Refresh (City Never Sleeps)',
    description:
      'Refreshed leather pompadour jacket, razor glint shaders, and clean silhouette adjustments for Shiv.',
    remoteUrl: 'https://deadlockmods.app/skins',
    category: 'Skins',
    likes: 589,
    downloadCount: 185160,
    author: 'PloobisMDL',
    hero: 'Shiv',
    images: [],
    isAudio: false,
    isNSFW: false,
    updatedAt: '2026-11-26T14:40:00.000Z',
  },
  {
    id: 'mod_fb_hp_colors',
    remoteId: '601006',
    name: 'HP Colors v3 + Shield & Buff Timers',
    description:
      'Customizable health & shield bar palette, soul orb clarity highlights, and Mid-Boss / Urn respawn HUD indicators.',
    remoteUrl: 'https://deadlockmods.app/mods',
    category: 'HUD & UI',
    likes: 1120,
    downloadCount: 312450,
    author: 'HantuRaya',
    hero: null,
    images: [],
    isAudio: false,
    isNSFW: false,
    updatedAt: '2026-11-30T04:10:00.000Z',
  },
  {
    id: 'mod_fb_toon_ivy',
    remoteId: '601007',
    name: 'Gargoyle Stonework Ivy (Soul Orb Fix)',
    description:
      'Stylized cel-etched gargoyle stone shading for Ivy with updated kudzu vine decals.',
    remoteUrl: 'https://deadlockmods.app/skins',
    category: 'Skins',
    likes: 534,
    downloadCount: 177532,
    author: 'basilisken',
    hero: 'Ivy',
    images: [],
    isAudio: false,
    isNSFW: false,
    updatedAt: '2026-11-24T16:20:00.000Z',
  },
  {
    id: 'mod_fb_crisp_audio',
    remoteId: '601008',
    name: 'Acoustic Parry & Soul Deny Cue Pack',
    description:
      'Balanced studio-grade audio cues for parry windows, soul denies, and heavy melee charge windups.',
    remoteUrl: 'https://deadlockmods.app/mods',
    category: 'Audio',
    likes: 410,
    downloadCount: 98420,
    author: 'DeadworksAudio',
    hero: null,
    images: [],
    isAudio: true,
    isNSFW: false,
    updatedAt: '2026-11-22T11:00:00.000Z',
  },
]

function normalizeApiMod(raw: Record<string, unknown>): CatalogMod {
  return {
    id: String(raw.id ?? `mod_${raw.remoteId}`),
    remoteId: String(raw.remoteId ?? ''),
    name: String(raw.name ?? 'Untitled Mod'),
    description: String(raw.description ?? '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .trim(),
    remoteUrl: String(raw.remoteUrl ?? 'https://deadlockmods.app/mods'),
    category: raw.isAudio
      ? 'Audio'
      : String(raw.category ?? 'Gameplay & Misc'),
    likes: Number(raw.likes ?? 0),
    downloadCount: Number(raw.downloadCount ?? 0),
    author: String(raw.author ?? 'Unknown'),
    hero: raw.hero ? String(raw.hero) : null,
    images: Array.isArray(raw.images) ? raw.images.map(String) : [],
    isAudio: Boolean(raw.isAudio),
    isNSFW: Boolean(raw.isNSFW),
    updatedAt: String(
      raw.remoteUpdatedAt ?? raw.updatedAt ?? new Date().toISOString(),
    ),
  }
}

export async function fetchCatalogMods(forceRefresh = false): Promise<{
  mods: CatalogMod[]
  source: 'live' | 'cache' | 'fallback'
}> {
  fs.mkdirSync(DATA_DIR, { recursive: true })

  if (!forceRefresh && fs.existsSync(CACHE_FILE)) {
    try {
      const cached = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) as {
        fetchedAt: number
        mods: CatalogMod[]
      }
      if (Date.now() - cached.fetchedAt < CACHE_TTL_MS && cached.mods.length > 0) {
        return { mods: cached.mods, source: 'cache' }
      }
    } catch {
      // ignore stale cache
    }
  }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 7000)
    const res = await fetch(`${UPSTREAM_BASE}/mods`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    clearTimeout(timeout)

    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as Array<Record<string, unknown>>
    const mods = data
      .map(normalizeApiMod)
      .filter((m) => !m.isNSFW)
      .slice(0, 250)

    if (mods.length > 0) {
      fs.writeFileSync(
        CACHE_FILE,
        JSON.stringify({ fetchedAt: Date.now(), mods }, null, 2),
        'utf8',
      )
      return { mods, source: 'live' }
    }
  } catch {
    // Fall back to cached snapshot if available, else built-in curated catalog
    if (fs.existsSync(CACHE_FILE)) {
      try {
        const cached = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) as {
          mods: CatalogMod[]
        }
        if (cached.mods?.length) return { mods: cached.mods, source: 'cache' }
      } catch {
        // ignore
      }
    }
  }

  return { mods: FALLBACK_CATALOG, source: 'fallback' }
}

export async function fetchModDownloads(remoteId: string): Promise<ModDownloadEntry[]> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 6000)
    const res = await fetch(`${UPSTREAM_BASE}/mods/${encodeURIComponent(remoteId)}/downloads`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    clearTimeout(timeout)
    if (!res.ok) return []
    const body = (await res.json()) as { downloads?: ModDownloadEntry[] }
    return Array.isArray(body.downloads) ? body.downloads : []
  } catch {
    return []
  }
}
