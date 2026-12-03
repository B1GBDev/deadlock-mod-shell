import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import {
  SANDBOX_DEADLOCK_DIR,
  STAGED_MODS_DIR,
  backupGameinfo,
  clearAllAddons,
  createStubVpkBuffer,
  getDiskStatus,
  importUnmanagedVpks,
  loadState,
  resolveEffectivePaths,
  restoreGameinfoBackup,
  saveState,
  setGameinfoModeOnDisk,
  stageUploadedModBuffer,
  syncProfileToDisk,
  writeCrosshairToAutoexec,
} from './modEngine.js'
import { fetchCatalogMods, fetchModDownloads } from './catalog.js'
import {
  getDispatchFeed,
  getGlobalItemMeta,
  getHeroDossier,
  getHeroMeta,
  getLeaderboardAndDistribution,
  getLiveApiTelemetry,
  getPlayerProfile,
  searchPlayers,
} from './tracker.js'

const app = express()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 250 * 1024 * 1024 }, // 250 MB local archive limit
})

app.use(cors())
app.use(express.json({ limit: '5mb' }))

function buildAppPayload() {
  const state = loadState()
  const disk = getDiskStatus(state)
  return { state, disk }
}

// --- Core State & Disk Health ---
app.get('/api/state', (_req, res) => {
  res.json(buildAppPayload())
})

app.patch('/api/settings', (req, res) => {
  const state = loadState()
  const {
    deadlockPath,
    useSandbox,
    autoPatchOnSync,
    singleSkinPerHero,
    activeThemeId,
    customThemes,
  } = req.body

  if (typeof useSandbox === 'boolean') {
    state.useSandbox = useSandbox
    if (useSandbox) {
      state.deadlockPath = SANDBOX_DEADLOCK_DIR
    }
  }
  if (typeof deadlockPath === 'string' && deadlockPath.trim()) {
    state.deadlockPath = deadlockPath.trim()
    if (deadlockPath.trim() !== SANDBOX_DEADLOCK_DIR) {
      state.useSandbox = false
    }
  }
  if (typeof autoPatchOnSync === 'boolean') state.autoPatchOnSync = autoPatchOnSync
  if (typeof singleSkinPerHero === 'boolean') state.singleSkinPerHero = singleSkinPerHero
  if (typeof activeThemeId === 'string') state.activeThemeId = activeThemeId
  if (Array.isArray(customThemes)) state.customThemes = customThemes

  saveState(state)
  res.json(buildAppPayload())
})

// --- Sync & Gameinfo Operations ---
app.post('/api/sync', (_req, res) => {
  const state = loadState()
  const result = syncProfileToDisk(state)
  res.json({ ...result, ...buildAppPayload() })
})

app.post('/api/gameinfo/mode', (req, res) => {
  const state = loadState()
  const mode = req.body.mode === 'modded' ? 'modded' : 'vanilla'
  if (mode === 'modded') {
    syncProfileToDisk(state)
  }
  const result = setGameinfoModeOnDisk(state, mode)
  res.json({ ...result, ...buildAppPayload() })
})

app.get('/api/gameinfo/raw', (_req, res) => {
  const state = loadState()
  const { gameinfoPath, autoexecPath } = resolveEffectivePaths(state)
  const gameinfo = fs.existsSync(gameinfoPath)
    ? fs.readFileSync(gameinfoPath, 'utf8')
    : ''
  const autoexec = fs.existsSync(autoexecPath)
    ? fs.readFileSync(autoexecPath, 'utf8')
    : ''
  res.json({ gameinfoPath, gameinfo, autoexecPath, autoexec })
})

app.put('/api/gameinfo/raw', (req, res) => {
  const state = loadState()
  const { gameinfoPath, backupPath } = resolveEffectivePaths(state)
  if (typeof req.body.content !== 'string') {
    res.status(400).json({ ok: false, message: 'Missing content string.' })
    return
  }
  if (fs.existsSync(gameinfoPath) && !fs.existsSync(backupPath)) {
    fs.copyFileSync(gameinfoPath, backupPath)
  }
  fs.mkdirSync(path.dirname(gameinfoPath), { recursive: true })
  fs.writeFileSync(gameinfoPath, req.body.content, 'utf8')
  res.json({ ok: true, message: 'Saved raw gameinfo.gi changes.', ...buildAppPayload() })
})

app.post('/api/gameinfo/backup', (_req, res) => {
  const state = loadState()
  const result = backupGameinfo(state)
  res.json({ ...result, ...buildAppPayload() })
})

app.post('/api/gameinfo/restore', (_req, res) => {
  const state = loadState()
  const result = restoreGameinfoBackup(state)
  res.json({ ...result, ...buildAppPayload() })
})

app.post('/api/addons/clear', (_req, res) => {
  const state = loadState()
  const result = clearAllAddons(state)
  res.json({
    ...result,
    message: `Removed ${result.removed} .vpk file(s) from citadel/addons and reset gameinfo.gi to Vanilla.`,
    ...buildAppPayload(),
  })
})

app.post('/api/addons/import-unmanaged', (_req, res) => {
  const state = loadState()
  const imported = importUnmanagedVpks(state)
  res.json({
    ok: true,
    importedCount: imported.length,
    message: `Imported ${imported.length} unmanaged .vpk file(s) into your library.`,
    ...buildAppPayload(),
  })
})

// --- Profiles Management ---
app.post('/api/profiles', (req, res) => {
  const state = loadState()
  const name = String(req.body.name || 'Custom Profile').trim()
  const description = String(req.body.description || 'Personal mod loadout').trim()
  const cloneFromId = req.body.cloneFromId as string | undefined
  const source = cloneFromId
    ? state.profiles.find((p) => p.id === cloneFromId)
    : undefined

  const newProfile = {
    id: `profile_${crypto.randomBytes(4).toString('hex')}`,
    name,
    description,
    enabledModIds: source ? [...source.enabledModIds] : [],
    loadOrder: source
      ? [...source.loadOrder]
      : state.installedMods.map((m) => m.id),
    heroSkinMap: source ? { ...source.heroSkinMap } : {},
    createdAt: new Date().toISOString(),
  }

  state.profiles.push(newProfile)
  state.activeProfileId = newProfile.id
  saveState(state)
  syncProfileToDisk(state)
  res.json({ ok: true, profile: newProfile, ...buildAppPayload() })
})

app.post('/api/profiles/import', (req, res) => {
  const state = loadState()
  const imported = req.body.profile
  if (!imported || typeof imported.name !== 'string') {
    res.status(400).json({ ok: false, message: 'Invalid profile JSON.' })
    return
  }
  const validModIds = new Set(state.installedMods.map((m) => m.id))
  const newProfile = {
    id: `profile_${crypto.randomBytes(4).toString('hex')}`,
    name: `${imported.name} (Imported)`,
    description: String(imported.description || 'Imported profile'),
    enabledModIds: Array.isArray(imported.enabledModIds)
      ? imported.enabledModIds.filter((id: string) => validModIds.has(id))
      : [],
    loadOrder: Array.isArray(imported.loadOrder)
      ? imported.loadOrder.filter((id: string) => validModIds.has(id))
      : state.installedMods.map((m) => m.id),
    heroSkinMap: {},
    createdAt: new Date().toISOString(),
  }
  state.profiles.push(newProfile)
  state.activeProfileId = newProfile.id
  saveState(state)
  syncProfileToDisk(state)
  res.json({ ok: true, profile: newProfile, ...buildAppPayload() })
})

app.post('/api/profiles/:id/activate', (req, res) => {
  const state = loadState()
  const target = state.profiles.find((p) => p.id === req.params.id)
  if (!target) {
    res.status(404).json({ ok: false, message: 'Profile not found.' })
    return
  }
  state.activeProfileId = target.id
  saveState(state)
  const syncRes = syncProfileToDisk(state)
  res.json({ ok: true, message: `Switched to "${target.name}". ${syncRes.message}`, ...buildAppPayload() })
})

app.delete('/api/profiles/:id', (req, res) => {
  const state = loadState()
  if (state.profiles.length <= 1) {
    res.status(400).json({ ok: false, message: 'Cannot delete your last remaining profile.' })
    return
  }
  state.profiles = state.profiles.filter((p) => p.id !== req.params.id)
  if (!state.profiles.some((p) => p.id === state.activeProfileId)) {
    state.activeProfileId = state.profiles[0].id
  }
  saveState(state)
  syncProfileToDisk(state)
  res.json({ ok: true, ...buildAppPayload() })
})

// --- Library Mod Toggling, Reordering, Hero Skins, Removal ---
app.post('/api/mods/:id/toggle', (req, res) => {
  const state = loadState()
  const profile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  const mod = state.installedMods.find((m) => m.id === req.params.id)

  if (!profile || !mod) {
    res.status(404).json({ ok: false, message: 'Mod or profile not found.' })
    return
  }

  const currentlyEnabled = profile.enabledModIds.includes(mod.id)
  const nextEnabled =
    typeof req.body?.enabled === 'boolean' ? req.body.enabled : !currentlyEnabled

  if (nextEnabled) {
    if (
      state.singleSkinPerHero &&
      mod.hero &&
      mod.category.toLowerCase().includes('skin')
    ) {
      const sameHeroSkinIds = state.installedMods
        .filter(
          (m) =>
            m.id !== mod.id &&
            m.hero === mod.hero &&
            m.category.toLowerCase().includes('skin'),
        )
        .map((m) => m.id)
      profile.enabledModIds = profile.enabledModIds.filter(
        (id) => !sameHeroSkinIds.includes(id),
      )
      profile.heroSkinMap[mod.hero] = mod.id
    }
    if (!profile.enabledModIds.includes(mod.id)) {
      profile.enabledModIds.push(mod.id)
    }
    if (!profile.loadOrder.includes(mod.id)) {
      profile.loadOrder.push(mod.id)
    }
  } else {
    profile.enabledModIds = profile.enabledModIds.filter((id) => id !== mod.id)
    if (mod.hero && profile.heroSkinMap[mod.hero] === mod.id) {
      delete profile.heroSkinMap[mod.hero]
    }
  }

  saveState(state)
  syncProfileToDisk(state)
  res.json({ ok: true, ...buildAppPayload() })
})

app.post('/api/mods/reorder', (req, res) => {
  const state = loadState()
  const profile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  if (!profile || !Array.isArray(req.body.loadOrder)) {
    res.status(400).json({ ok: false, message: 'Invalid loadOrder array.' })
    return
  }
  profile.loadOrder = req.body.loadOrder.map(String)
  saveState(state)
  syncProfileToDisk(state)
  res.json({ ok: true, ...buildAppPayload() })
})

app.delete('/api/mods/:id', (req, res) => {
  const state = loadState()
  const modId = req.params.id
  state.installedMods = state.installedMods.filter((m) => m.id !== modId)
  for (const p of state.profiles) {
    p.enabledModIds = p.enabledModIds.filter((id) => id !== modId)
    p.loadOrder = p.loadOrder.filter((id) => id !== modId)
    for (const [hero, assigned] of Object.entries(p.heroSkinMap)) {
      if (assigned === modId) delete p.heroSkinMap[hero]
    }
  }

  const modDir = path.join(STAGED_MODS_DIR, modId)
  if (fs.existsSync(modDir)) {
    fs.rmSync(modDir, { recursive: true, force: true })
  }

  saveState(state)
  syncProfileToDisk(state)
  res.json({ ok: true, message: 'Uninstalled mod and re-synced addons.', ...buildAppPayload() })
})

// --- Local File Upload (.vpk or .zip) ---
app.post('/api/mods/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ ok: false, message: 'No .vpk or .zip file uploaded.' })
    return
  }
  const state = loadState()
  const rawName = req.body.name || req.file.originalname.replace(/\.(vpk|zip)$/i, '')
  const mod = stageUploadedModBuffer(state, req.file.originalname, req.file.buffer, {
    name: String(rawName),
    author: String(req.body.author || 'Local Author'),
    category: String(req.body.category || 'Gameplay & Misc'),
    hero: req.body.hero ? String(req.body.hero) : null,
    description: String(
      req.body.description || `Installed from local archive ${req.file.originalname}.`,
    ),
    source: 'local',
  })

  res.json({
    ok: true,
    mod,
    message: `Staged & deployed "${mod.name}" (${mod.vpkFiles.join(', ')}).`,
    ...buildAppPayload(),
  })
})

// --- Catalog & 1-Click Store Install ---
app.get('/api/catalog', async (req, res) => {
  const refresh = req.query.refresh === '1'
  const result = await fetchCatalogMods(refresh)
  res.json(result)
})

app.get('/api/catalog/:remoteId/downloads', async (req, res) => {
  const downloads = await fetchModDownloads(req.params.remoteId)
  res.json({ downloads })
})

app.post('/api/catalog/install', async (req, res) => {
  const state = loadState()
  const { mod, mode } = req.body as {
    mod: {
      id?: string
      remoteId?: string
      name: string
      author?: string
      category?: string
      hero?: string | null
      description?: string
      images?: string[]
      remoteUrl?: string
    }
    mode?: 'real' | 'stub'
  }

  if (!mod?.name) {
    res.status(400).json({ ok: false, message: 'Missing mod metadata.' })
    return
  }

  const imageUrl = Array.isArray(mod.images) && mod.images.length > 0 ? mod.images[0] : null

  // If user requested real archive download and remoteId exists, try fetching the archive!
  if (mode !== 'stub' && mod.remoteId) {
    try {
      const downloads = await fetchModDownloads(mod.remoteId)
      const preferred =
        downloads.find((d) => d.name.toLowerCase().endsWith('.zip')) ||
        downloads.find((d) => d.name.toLowerCase().endsWith('.vpk')) ||
        downloads[0]

      // Download directly if reasonably sized (< 120MB) and .zip/.vpk
      if (
        preferred &&
        preferred.size < 120 * 1024 * 1024 &&
        /\.(zip|vpk)$/i.test(preferred.name)
      ) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 25000)
        const dlRes = await fetch(preferred.url, { signal: controller.signal })
        clearTimeout(timer)
        if (dlRes.ok) {
          const arrayBuf = await dlRes.arrayBuffer()
          const installed = stageUploadedModBuffer(
            state,
            preferred.name,
            Buffer.from(arrayBuf),
            {
              id: mod.id,
              remoteId: mod.remoteId,
              name: mod.name,
              author: mod.author,
              category: mod.category,
              hero: mod.hero,
              description: mod.description,
              imageUrl,
              remoteUrl: mod.remoteUrl,
              source: 'store',
            },
          )
          res.json({
            ok: true,
            mod: installed,
            message: `Downloaded & extracted "${installed.name}" (${installed.vpkFiles.join(', ')}) into citadel/addons!`,
            ...buildAppPayload(),
          })
          return
        }
      }
    } catch {
      // Gracefully fall back to staging a clean VPK v2 container if remote archive is .7z/.rar or network times out
    }
  }

  // Instant VPK v2 container staging (works for quick testing, offline mode, or .7z-only mods)
  const slug = mod.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 28)
  const stubBuf = createStubVpkBuffer(mod.name)
  const installed = stageUploadedModBuffer(state, `${slug || 'mod'}_dir.vpk`, stubBuf, {
    id: mod.id,
    remoteId: mod.remoteId,
    name: mod.name,
    author: mod.author,
    category: mod.category,
    hero: mod.hero,
    description: mod.description,
    imageUrl,
    remoteUrl: mod.remoteUrl,
    source: mode === 'stub' ? 'Simulated' : 'store',
  })

  res.json({
    ok: true,
    mod: installed,
    message: `Installed "${installed.name}" -> staged VPK & synced to citadel/addons!`,
    ...buildAppPayload(),
  })
})

// --- Crosshair & autoexec.cfg ---
app.post('/api/crosshair/save', (req, res) => {
  const state = loadState()
  if (!req.body.crosshair) {
    res.status(400).json({ ok: false, message: 'Missing crosshair config.' })
    return
  }
  state.crosshair = req.body.crosshair
  saveState(state)

  if (req.body.writeAutoexec) {
    const result = writeCrosshairToAutoexec(state, req.body.crosshair)
    res.json({
      ok: true,
      message: `Wrote crosshair convars to ${result.path}`,
      autoexecContent: result.content,
      ...buildAppPayload(),
    })
    return
  }

  res.json({ ok: true, message: 'Saved crosshair preset.', ...buildAppPayload() })
})

// --- Tracklock Meta, Dispatch News/Patches, Pro Bans, Player Stats & Notes ---
app.get('/api/health/upstream', async (_req, res) => {
  try {
    const telemetry = await getLiveApiTelemetry()
    res.json(telemetry)
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.get('/api/tracker/dispatch', async (req, res) => {
  try {
    const data = await getDispatchFeed(req.query.refresh === '1')
    res.json(data)
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.get('/api/tracker/heroes', async (req, res) => {
  try {
    const heroes = await getHeroMeta(req.query.refresh === '1')
    res.json({ heroes })
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.get('/api/tracker/heroes/:heroId', async (req, res) => {
  try {
    const dossier = await getHeroDossier(Number(req.params.heroId))
    if (!dossier) {
      res.status(404).json({ message: 'Hero not found.' })
      return
    }
    res.json(dossier)
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.get('/api/tracker/items', async (_req, res) => {
  try {
    const items = await getGlobalItemMeta()
    res.json({ items })
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.get('/api/tracker/players/search', async (req, res) => {
  try {
    const q = String(req.query.q ?? '')
    const hits = await searchPlayers(q)
    res.json({ hits })
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.get('/api/tracker/players/:accountId', async (req, res) => {
  try {
    const id = Number(req.params.accountId)
    if (!id || Number.isNaN(id)) {
      res.status(400).json({ message: 'Invalid numeric Account ID.' })
      return
    }
    const profile = await getPlayerProfile(id)
    res.json({ profile })
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.get('/api/tracker/leaderboard', async (req, res) => {
  try {
    const region = String(req.query.region || 'NAmerica')
    const heroId = req.query.heroId ? Number(req.query.heroId) : undefined
    const data = await getLeaderboardAndDistribution(region, heroId)
    res.json(data)
  } catch (err) {
    res.status(502).json({ message: String(err) })
  }
})

app.post('/api/tracker/pin', (req, res) => {
  const state = loadState()
  const { account } = req.body as {
    account: { accountId: number; personaName: string; avatarUrl?: string | null } | null
  }
  state.pinnedAccount = account
    ? {
        accountId: Number(account.accountId),
        personaName: String(account.personaName),
        avatarUrl: account.avatarUrl ?? null,
      }
    : null
  saveState(state)
  res.json({
    ok: true,
    message: state.pinnedAccount
      ? `Pinned ${state.pinnedAccount.personaName} (#${state.pinnedAccount.accountId}) to your Command Center!`
      : 'Unpinned personal account.',
    ...buildAppPayload(),
  })
})

app.post('/api/tracker/watchlist', (req, res) => {
  const state = loadState()
  const { accountId, personaName, avatarUrl, note } = req.body
  const numId = Number(accountId)
  if (!numId) {
    res.status(400).json({ ok: false, message: 'Invalid Account ID.' })
    return
  }
  const existingIdx = state.watchlist.findIndex((w) => w.accountId === numId)
  const entry = {
    accountId: numId,
    personaName: String(personaName || `Player #${numId}`),
    avatarUrl: avatarUrl ? String(avatarUrl) : null,
    note: note ? String(note) : undefined,
  }
  if (existingIdx >= 0) {
    state.watchlist[existingIdx] = entry
  } else {
    state.watchlist.unshift(entry)
  }
  saveState(state)
  res.json({
    ok: true,
    message: `Saved ${entry.personaName} to Friends & Rivals Watchlist.`,
    ...buildAppPayload(),
  })
})

app.delete('/api/tracker/watchlist/:accountId', (req, res) => {
  const state = loadState()
  const numId = Number(req.params.accountId)
  state.watchlist = state.watchlist.filter((w) => w.accountId !== numId)
  saveState(state)
  res.json({
    ok: true,
    message: 'Removed player from Watchlist.',
    ...buildAppPayload(),
  })
})

app.put('/api/tracker/hero-notes/:heroName', (req, res) => {
  const state = loadState()
  const heroName = req.params.heroName
  const matchupNotes = String(req.body.matchupNotes ?? '')
  const customBuildItems = String(req.body.customBuildItems ?? '')
  state.heroNotes[heroName] = {
    matchupNotes,
    customBuildItems,
    updatedAt: new Date().toISOString(),
  }
  saveState(state)
  res.json({
    ok: true,
    message: `Saved personal notes & build scratchpad for ${heroName}.`,
    ...buildAppPayload(),
  })
})

// Serve static Vite build in production mode (`npm start`)
const distPath = path.join(process.cwd(), 'dist')
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))
}

const PORT = Number(process.env.PORT || 3001)
app.listen(PORT, '0.0.0.0', () => {
  const state = loadState()
  console.log(
    `[Deadlock Mod Shell API] Listening on http://localhost:${PORT} (target: ${state.deadlockPath})`,
  )
})
