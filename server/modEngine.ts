import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import AdmZip from 'adm-zip'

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
  vpkFiles: string[] // relative filenames inside data/mods/<id>/
  sizeBytes: number
  installedAt: string
  source: 'store' | 'Simulated' | 'local' | 'unmanaged-import'
}

export interface ModProfile {
  id: string
  name: string
  description: string
  enabledModIds: string[]
  loadOrder: string[] // ordered mod IDs (index 0 -> pak01_dir.vpk, highest priority)
  heroSkinMap: Record<string, string> // heroName -> modId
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

const ROOT_DIR = process.cwd()
export const DATA_DIR = path.join(ROOT_DIR, 'data')
export const STAGED_MODS_DIR = path.join(DATA_DIR, 'mods')
export const SANDBOX_DEADLOCK_DIR = path.join(DATA_DIR, 'sandbox-deadlock')
const STATE_FILE = path.join(DATA_DIR, 'state.json')
const MANAGED_MANIFEST = '.dlmm-shell-managed.json'

const DEFAULT_GAMEINFO_CONTENT = `"GameInfo"
{
\tgame \t\t"citadel"
\ttitle \t\t"Citadel"
\ttype\t\tmultiplayer_only
\tnomodelbrowse 1
\thidefromtools 0

\tFileSystem
\t{
\t\tSteamAppId\t\t\t\t1422450

\t\t//
\t\t// Deadlock SearchPaths — patched by Deadlock Mod Shell when Modded mode is active
\t\t//
\t\tSearchPaths
\t\t{
\t\t\tGame\t\t\t\tcitadel
\t\t\tWrite\t\t\t\tcitadel
\t\t\tGame\t\t\t\tcitadel
\t\t\tGame\t\t\t\tcore
\t\t}
\t}
}
`

const DEFAULT_AUTOEXEC_CONTENT = `// Deadlock Personal autoexec.cfg
// Custom console commands & binds stay safe outside the managed block below.
fps_max 240
`

export const DEFAULT_CROSSHAIR: CrosshairConfig = {
  color: { r: 229, g: 206, b: 158 },
  pipBorder: true,
  pipGapStatic: true,
  pipOpacity: 0.9,
  width: 4,
  height: 10,
  gap: 3,
  dotOpacity: 0.85,
  dotOutlineOpacity: 0.9,
}

/**
 * Generates a valid binary Source 2 VPK v2 stub header + embedded metadata payload
 * so staged sample/simulated mods behave identically to real .vpk archives on disk.
 */
export function createStubVpkBuffer(label: string): Buffer {
  const header = Buffer.alloc(28)
  header.writeUInt32LE(0x55aa1234, 0) // Valve VPK signature
  header.writeUInt32LE(2, 4) // VPK v2
  header.writeUInt32LE(1, 8) // TreeSize (1 null byte = empty directory tree)
  header.writeUInt32LE(0, 12) // FileDataSectionSize
  header.writeUInt32LE(0, 16) // ArchiveMD5SectionSize
  header.writeUInt32LE(48, 20) // OtherMD5SectionSize
  header.writeUInt32LE(0, 24) // SignatureSectionSize
  const treeEnd = Buffer.from([0x00])
  const comment = Buffer.from(`DeadlockModShell:${label}:${new Date().toISOString()}`)
  return Buffer.concat([header, treeEnd, comment])
}

export function detectSteamDeadlockPaths(): string[] {
  const home = os.homedir()
  const candidates = [
    path.join(home, '.local/share/Steam/steamapps/common/Deadlock'),
    path.join(home, '.steam/steam/steamapps/common/Deadlock'),
    path.join(
      home,
      '.var/app/com.valvesoftware.Steam/.local/share/Steam/steamapps/common/Deadlock',
    ),
    'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Deadlock',
    'D:\\SteamLibrary\\steamapps\\common\\Deadlock',
    '/mnt/c/Program Files (x86)/Steam/steamapps/common/Deadlock',
  ]
  const found: string[] = []
  for (const candidate of candidates) {
    try {
      const gi = path.join(candidate, 'game', 'citadel', 'gameinfo.gi')
      if (fs.existsSync(gi)) {
        found.push(candidate)
      }
    } catch {
      // ignore inaccessible paths
    }
  }
  return Array.from(new Set(found))
}

export function ensureSandboxInitialized(): void {
  fs.mkdirSync(STAGED_MODS_DIR, { recursive: true })
  const citadelDir = path.join(SANDBOX_DEADLOCK_DIR, 'game', 'citadel')
  const addonsDir = path.join(citadelDir, 'addons')
  const cfgDir = path.join(citadelDir, 'cfg')
  fs.mkdirSync(addonsDir, { recursive: true })
  fs.mkdirSync(cfgDir, { recursive: true })

  const gameinfoPath = path.join(citadelDir, 'gameinfo.gi')
  if (!fs.existsSync(gameinfoPath)) {
    fs.writeFileSync(gameinfoPath, DEFAULT_GAMEINFO_CONTENT, 'utf8')
  }

  const autoexecPath = path.join(cfgDir, 'autoexec.cfg')
  if (!fs.existsSync(autoexecPath)) {
    fs.writeFileSync(autoexecPath, DEFAULT_AUTOEXEC_CONTENT, 'utf8')
  }
}

function createInitialSeedState(): ShellState {
  ensureSandboxInitialized()
  const detected = detectSteamDeadlockPaths()
  const useSandbox = detected.length === 0
  const deadlockPath = useSandbox ? SANDBOX_DEADLOCK_DIR : detected[0]

  // Seed 2 starter staged mods so Library, Hero Skins, Load Order, and VPK deployment work right out of the box
  const starterMods: InstalledMod[] = [
    {
      id: 'mod_seed_yamato_crimson',
      remoteId: '551902',
      name: 'Yamato — Seventh Moon Syndicate Remodel',
      author: 'thiagolima13D',
      category: 'Skins',
      hero: 'Yamato',
      version: '2.1.0',
      description:
        'Lore-inspired crimson and brass syndicate attire for Yamato with updated blade sheen and portrait icons.',
      imageUrl: null,
      remoteUrl: 'https://deadlockmods.app/skins',
      vpkFiles: ['yamato_syndicate_dir.vpk'],
      sizeBytes: 0,
      installedAt: new Date(Date.now() - 86400_000 * 2).toISOString(),
      source: 'Simulated',
    },
    {
      id: 'mod_seed_clean_hud',
      remoteId: '549110',
      name: 'Crisp Occult Telemetry HUD & HP Bars',
      author: 'HantuRaya',
      category: 'HUD & UI',
      hero: null,
      version: '3.0.4',
      description:
        'High-contrast shield & vitality bars, compact soul counter, and mid-boss / urn timer callouts.',
      imageUrl: null,
      remoteUrl: 'https://deadlockmods.app/mods',
      vpkFiles: ['clean_telemetry_hud_dir.vpk'],
      sizeBytes: 0,
      installedAt: new Date(Date.now() - 86400_000).toISOString(),
      source: 'Simulated',
    },
  ]

  for (const mod of starterMods) {
    const dir = path.join(STAGED_MODS_DIR, mod.id)
    fs.mkdirSync(dir, { recursive: true })
    const vpkPath = path.join(dir, mod.vpkFiles[0])
    const buf = createStubVpkBuffer(mod.name)
    fs.writeFileSync(vpkPath, buf)
    mod.sizeBytes = buf.length
  }

  const defaultProfileId = 'profile_default'
  const compProfileId = 'profile_competitive'

  const initial: ShellState = {
    deadlockPath,
    useSandbox,
    autoPatchOnSync: true,
    singleSkinPerHero: true,
    activeThemeId: 'default',
    customThemes: [],
    activeProfileId: defaultProfileId,
    profiles: [
      {
        id: defaultProfileId,
        name: 'Default Loadout',
        description: 'Everyday skins + HUD telemetry improvements',
        enabledModIds: starterMods.map((m) => m.id),
        loadOrder: starterMods.map((m) => m.id),
        heroSkinMap: { Yamato: 'mod_seed_yamato_crimson' },
        createdAt: new Date().toISOString(),
      },
      {
        id: compProfileId,
        name: 'Competitive Clean',
        description: 'HUD & clarity tweaks only — default hero silhouettes',
        enabledModIds: ['mod_seed_clean_hud'],
        loadOrder: ['mod_seed_clean_hud', 'mod_seed_yamato_crimson'],
        heroSkinMap: {},
        createdAt: new Date().toISOString(),
      },
    ],
    installedMods: starterMods,
    crosshair: DEFAULT_CROSSHAIR,
    lastSyncAt: null,
    pinnedAccount: null,
    watchlist: [
      {
        accountId: 278919272,
        personaName: 'Parzelion',
        note: 'NA #1 Leaderboard Ref',
      },
      {
        accountId: 1682391475,
        personaName: 'adofan11',
        note: 'NA High Eternus Ref',
      },
    ],
    heroNotes: {
      Yamato: {
        matchupNotes:
          'Save Flying Strike to track dash-cancels. Rush Torment Pulse + Mystic Reverb into Spirit Snatch.',
        customBuildItems: 'Mystic Shot, Cold Front, Torment Pulse, Crimson Slash, Refresher',
        updatedAt: new Date().toISOString(),
      },
    },
  }

  fs.writeFileSync(STATE_FILE, JSON.stringify(initial, null, 2), 'utf8')
  syncProfileToDisk(initial)
  return initial
}

export function loadState(): ShellState {
  ensureSandboxInitialized()
  if (!fs.existsSync(STATE_FILE)) {
    return createInitialSeedState()
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8')
    const parsed = JSON.parse(raw) as ShellState
    if (parsed.useSandbox) {
      parsed.deadlockPath = SANDBOX_DEADLOCK_DIR
    }
    if (parsed.pinnedAccount === undefined) parsed.pinnedAccount = null
    if (!Array.isArray(parsed.watchlist)) {
      parsed.watchlist = [
        { accountId: 278919272, personaName: 'Parzelion', note: 'NA #1 Ref' },
        { accountId: 1682391475, personaName: 'adofan11', note: 'High Eternus Ref' },
      ]
    }
    if (!parsed.heroNotes || typeof parsed.heroNotes !== 'object') {
      parsed.heroNotes = {}
    }
    return parsed
  } catch {
    return createInitialSeedState()
  }
}

export function saveState(state: ShellState): ShellState {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8')
  return state
}

export function resolveEffectivePaths(state: ShellState) {
  const deadlockPath = state.useSandbox ? SANDBOX_DEADLOCK_DIR : state.deadlockPath
  const citadelPath = path.join(deadlockPath, 'game', 'citadel')
  const addonsPath = path.join(citadelPath, 'addons')
  const gameinfoPath = path.join(citadelPath, 'gameinfo.gi')
  const backupPath = path.join(citadelPath, 'gameinfo.gi.bak')
  const autoexecPath = path.join(citadelPath, 'cfg', 'autoexec.cfg')
  return {
    deadlockPath,
    citadelPath,
    addonsPath,
    gameinfoPath,
    backupPath,
    autoexecPath,
  }
}

export function detectGameinfoMode(content: string): 'modded' | 'vanilla' {
  // Check uncommented Game citadel/addons inside SearchPaths
  const lines = content.split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.startsWith('//')) continue
    if (/^(Game|Mod)\s+["']?citadel\/addons["']?/i.test(trimmed)) {
      return 'modded'
    }
  }
  return 'vanilla'
}

export function patchGameinfoContent(
  content: string,
  targetMode: 'modded' | 'vanilla',
): string {
  const eol = content.includes('\r\n') ? '\r\n' : '\n'
  const lines = content.split(/\r?\n/)

  // First remove existing citadel/addons search path entries to keep things idempotent
  const cleanedLines = lines.filter((line) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('//')) return true
    return !/^(Game|Mod)\s+["']?citadel\/addons["']?$/i.test(trimmed)
  })

  if (targetMode === 'vanilla') {
    return cleanedLines.join(eol)
  }

  // Insert `Game citadel/addons` (and `Mod citadel` if missing) right above `Write citadel`
  // or immediately after `SearchPaths {`
  const hasModCitadel = cleanedLines.some((l) => {
    const t = l.trim()
    return !t.startsWith('//') && /^Mod\s+["']?citadel["']?$/i.test(t)
  })

  let inserted = false
  const result: string[] = []
  let insideSearchPaths = false

  for (let i = 0; i < cleanedLines.length; i++) {
    const line = cleanedLines[i]
    const trimmed = line.trim()

    if (/^SearchPaths\b/i.test(trimmed)) {
      insideSearchPaths = true
    }

    if (
      insideSearchPaths &&
      !inserted &&
      !trimmed.startsWith('//') &&
      /^Write\s+["']?citadel["']?$/i.test(trimmed)
    ) {
      const indentMatch = line.match(/^(\s*)/)
      const indent = indentMatch ? indentMatch[1] : '\t\t\t'
      result.push(`${indent}Game\t\t\t\tcitadel/addons`)
      if (!hasModCitadel) {
        result.push(`${indent}Mod\t\t\t\tcitadel`)
      }
      inserted = true
    }

    result.push(line)
  }

  // Fallback if `Write citadel` wasn't found: insert right after SearchPaths opening brace
  if (!inserted) {
    const fallback: string[] = []
    let waitingBrace = false
    for (const line of result) {
      fallback.push(line)
      const trimmed = line.trim()
      if (/^SearchPaths\b/i.test(trimmed)) {
        if (trimmed.includes('{')) {
          fallback.push(`\t\t\tGame\t\t\t\tcitadel/addons`)
          if (!hasModCitadel) fallback.push(`\t\t\tMod\t\t\t\tcitadel`)
          inserted = true
        } else {
          waitingBrace = true
        }
      } else if (waitingBrace && trimmed.startsWith('{') && !inserted) {
        fallback.push(`\t\t\tGame\t\t\t\tcitadel/addons`)
        if (!hasModCitadel) fallback.push(`\t\t\tMod\t\t\t\tcitadel`)
        waitingBrace = false
        inserted = true
      }
    }
    return fallback.join(eol)
  }

  return result.join(eol)
}

export function setGameinfoModeOnDisk(
  state: ShellState,
  mode: 'modded' | 'vanilla',
): { ok: boolean; message: string; content?: string } {
  const { gameinfoPath, backupPath } = resolveEffectivePaths(state)
  if (!fs.existsSync(gameinfoPath)) {
    return {
      ok: false,
      message: `gameinfo.gi not found at ${gameinfoPath}. Verify your Deadlock folder in Settings.`,
    }
  }

  const current = fs.readFileSync(gameinfoPath, 'utf8')
  if (!fs.existsSync(backupPath)) {
    fs.writeFileSync(backupPath, current, 'utf8')
  }

  const updated = patchGameinfoContent(current, mode)
  fs.writeFileSync(gameinfoPath, updated, 'utf8')
  return {
    ok: true,
    message:
      mode === 'modded'
        ? 'Patched gameinfo.gi with citadel/addons SearchPath.'
        : 'Restored gameinfo.gi to clean Vanilla SearchPaths.',
    content: updated,
  }
}

export function backupGameinfo(state: ShellState): { ok: boolean; message: string } {
  const { gameinfoPath, backupPath } = resolveEffectivePaths(state)
  if (!fs.existsSync(gameinfoPath)) {
    return { ok: false, message: 'gameinfo.gi does not exist at configured path.' }
  }
  fs.copyFileSync(gameinfoPath, backupPath)
  return { ok: true, message: `Saved backup to ${backupPath}` }
}

export function restoreGameinfoBackup(state: ShellState): { ok: boolean; message: string } {
  const { gameinfoPath, backupPath } = resolveEffectivePaths(state)
  if (!fs.existsSync(backupPath)) {
    return { ok: false, message: 'No gameinfo.gi.bak backup file found yet.' }
  }
  fs.copyFileSync(backupPath, gameinfoPath)
  return { ok: true, message: 'Restored gameinfo.gi from backup.' }
}

interface ManagedManifestData {
  deployed: Array<{ pakFile: string; modId: string; modName: string }>
  updatedAt: string
}

export function syncProfileToDisk(state: ShellState): {
  ok: boolean
  deployedCount: number
  message: string
} {
  const { citadelPath, addonsPath, gameinfoPath } = resolveEffectivePaths(state)
  if (!fs.existsSync(citadelPath)) {
    return {
      ok: false,
      deployedCount: 0,
      message: `Citadel folder missing (${citadelPath}). Check Settings.`,
    }
  }

  fs.mkdirSync(addonsPath, { recursive: true })
  const manifestPath = path.join(addonsPath, MANAGED_MANIFEST)

  // Clean previously managed pakNN_dir.vpk files
  if (fs.existsSync(manifestPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ManagedManifestData
      for (const item of prev.deployed) {
        const target = path.join(addonsPath, item.pakFile)
        if (fs.existsSync(target)) {
          fs.unlinkSync(target)
        }
      }
    } catch {
      // ignore corrupt manifest
    }
  }

  const profile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  if (!profile) {
    return { ok: false, deployedCount: 0, message: 'No active profile found.' }
  }

  // Order enabled mods according to profile.loadOrder
  const orderedIds = [
    ...profile.loadOrder.filter((id) => profile.enabledModIds.includes(id)),
    ...profile.enabledModIds.filter((id) => !profile.loadOrder.includes(id)),
  ]

  // Check existing unmanaged pak numbers so we never overwrite a foreign pakNN_dir.vpk
  const existingFiles = new Set(fs.readdirSync(addonsPath))
  let pakIndex = 1
  const deployed: Array<{ pakFile: string; modId: string; modName: string }> = []

  for (const modId of orderedIds) {
    const mod = state.installedMods.find((m) => m.id === modId)
    if (!mod) continue

    for (const vpkRel of mod.vpkFiles) {
      const src = path.join(STAGED_MODS_DIR, mod.id, vpkRel)
      if (!fs.existsSync(src)) continue

      let pakName = `pak${String(pakIndex).padStart(2, '0')}_dir.vpk`
      while (existingFiles.has(pakName)) {
        pakIndex++
        pakName = `pak${String(pakIndex).padStart(2, '0')}_dir.vpk`
      }

      fs.copyFileSync(src, path.join(addonsPath, pakName))
      existingFiles.add(pakName)
      deployed.push({ pakFile: pakName, modId: mod.id, modName: mod.name })
      pakIndex++
    }
  }

  const manifest: ManagedManifestData = {
    deployed,
    updatedAt: new Date().toISOString(),
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8')

  if (state.autoPatchOnSync && fs.existsSync(gameinfoPath)) {
    setGameinfoModeOnDisk(state, deployed.length > 0 ? 'modded' : 'vanilla')
  }

  state.lastSyncAt = manifest.updatedAt
  saveState(state)

  return {
    ok: true,
    deployedCount: deployed.length,
    message:
      deployed.length > 0
        ? `Deployed ${deployed.length} VPK archive(s) to citadel/addons (${deployed[0].pakFile}${deployed.length > 1 ? `..${deployed[deployed.length - 1].pakFile}` : ''}).`
        : 'Cleared managed VPKs (0 mods enabled in profile).',
  }
}

export function clearAllAddons(state: ShellState): { ok: boolean; removed: number } {
  const { addonsPath } = resolveEffectivePaths(state)
  if (!fs.existsSync(addonsPath)) return { ok: true, removed: 0 }

  let removed = 0
  for (const entry of fs.readdirSync(addonsPath)) {
    if (entry.endsWith('.vpk') || entry === MANAGED_MANIFEST) {
      fs.unlinkSync(path.join(addonsPath, entry))
      if (entry.endsWith('.vpk')) removed++
    }
  }
  setGameinfoModeOnDisk(state, 'vanilla')
  return { ok: true, removed }
}

export function getDiskStatus(state: ShellState): DiskStatus {
  const {
    deadlockPath,
    citadelPath,
    addonsPath,
    gameinfoPath,
    backupPath,
    autoexecPath,
  } = resolveEffectivePaths(state)

  const pathValid = fs.existsSync(gameinfoPath)
  let gameinfoMode: 'modded' | 'vanilla' | 'missing' = 'missing'
  if (pathValid) {
    gameinfoMode = detectGameinfoMode(fs.readFileSync(gameinfoPath, 'utf8'))
  }

  const manifestPath = path.join(addonsPath, MANAGED_MANIFEST)
  let managedMap = new Map<string, { modId: string; modName: string }>()
  if (fs.existsSync(manifestPath)) {
    try {
      const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ManagedManifestData
      managedMap = new Map(
        m.deployed.map((d) => [d.pakFile, { modId: d.modId, modName: d.modName }]),
      )
    } catch {
      // ignore
    }
  }

  const deployedPaks: DiskStatus['deployedPaks'] = []
  const unmanagedVpks: string[] = []

  if (fs.existsSync(addonsPath)) {
    const entries = fs
      .readdirSync(addonsPath)
      .filter((f) => f.toLowerCase().endsWith('.vpk'))
      .sort()
    for (const file of entries) {
      const stat = fs.statSync(path.join(addonsPath, file))
      const meta = managedMap.get(file)
      deployedPaks.push({
        pakFile: file,
        modId: meta?.modId ?? null,
        modName: meta?.modName ?? null,
        sizeBytes: stat.size,
        managed: Boolean(meta),
      })
      if (!meta) {
        unmanagedVpks.push(file)
      }
    }
  }

  // Detect hero skin overlaps in active profile
  const conflicts: string[] = []
  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  if (activeProfile) {
    const byHero = new Map<string, string[]>()
    for (const modId of activeProfile.enabledModIds) {
      const mod = state.installedMods.find((m) => m.id === modId)
      if (mod?.hero && mod.category.toLowerCase().includes('skin')) {
        const list = byHero.get(mod.hero) ?? []
        list.push(mod.name)
        byHero.set(mod.hero, list)
      }
    }
    for (const [hero, names] of byHero.entries()) {
      if (names.length > 1) {
        conflicts.push(
          `Multiple skins enabled for ${hero}: ${names.join(' vs. ')} (lower pak number wins).`,
        )
      }
    }
  }

  return {
    deadlockPath,
    citadelPath,
    addonsPath,
    gameinfoPath,
    backupExists: fs.existsSync(backupPath),
    autoexecPath,
    pathValid,
    isSandbox: state.useSandbox,
    detectedSteamPaths: detectSteamDeadlockPaths(),
    gameinfoMode,
    deployedPaks,
    unmanagedVpks,
    conflicts,
  }
}

export function importUnmanagedVpks(state: ShellState): InstalledMod[] {
  const { addonsPath } = resolveEffectivePaths(state)
  const status = getDiskStatus(state)
  const imported: InstalledMod[] = []
  const profile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]

  for (const filename of status.unmanagedVpks) {
    const srcPath = path.join(addonsPath, filename)
    if (!fs.existsSync(srcPath)) continue

    const id = `mod_local_${crypto.randomBytes(4).toString('hex')}`
    const targetDir = path.join(STAGED_MODS_DIR, id)
    fs.mkdirSync(targetDir, { recursive: true })
    const destFile = path.join(targetDir, filename)
    fs.copyFileSync(srcPath, destFile)
    const size = fs.statSync(destFile).size
    fs.unlinkSync(srcPath) // now managed via staged folder

    const cleanTitle = filename
      .replace(/_dir\.vpk$/i, '')
      .replace(/\.vpk$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())

    const mod: InstalledMod = {
      id,
      name: `${cleanTitle} (Imported)`,
      author: 'Local Addon',
      category: 'Gameplay & Misc',
      hero: null,
      version: '1.0.0',
      description: `Imported directly from unmanaged file ${filename} in citadel/addons.`,
      vpkFiles: [filename],
      sizeBytes: size,
      installedAt: new Date().toISOString(),
      source: 'unmanaged-import',
    }

    state.installedMods.push(mod)
    if (profile) {
      profile.enabledModIds.push(mod.id)
      profile.loadOrder.push(mod.id)
    }
    imported.push(mod)
  }

  saveState(state)
  syncProfileToDisk(state)
  return imported
}

export function stageUploadedModBuffer(
  state: ShellState,
  originalFilename: string,
  buffer: Buffer,
  metadata: {
    id?: string
    remoteId?: string
    name: string
    author?: string
    category?: string
    hero?: string | null
    description?: string
    imageUrl?: string | null
    remoteUrl?: string | null
    source: InstalledMod['source']
  },
): InstalledMod {
  const modId =
    metadata.id ||
    (metadata.remoteId ? `mod_gb_${metadata.remoteId}` : `mod_${crypto.randomBytes(5).toString('hex')}`)

  const modDir = path.join(STAGED_MODS_DIR, modId)
  if (fs.existsSync(modDir)) {
    fs.rmSync(modDir, { recursive: true, force: true })
  }
  fs.mkdirSync(modDir, { recursive: true })

  const lower = originalFilename.toLowerCase()
  const vpkFiles: string[] = []
  let totalBytes = 0

  if (lower.endsWith('.zip')) {
    const zip = new AdmZip(buffer)
    const entries = zip.getEntries()
    for (const entry of entries) {
      if (!entry.isDirectory && entry.entryName.toLowerCase().endsWith('.vpk')) {
        const base = path.basename(entry.entryName)
        const data = entry.getData()
        fs.writeFileSync(path.join(modDir, base), data)
        vpkFiles.push(base)
        totalBytes += data.length
      }
    }
  } else if (lower.endsWith('.vpk')) {
    const safeName = path.basename(originalFilename)
    fs.writeFileSync(path.join(modDir, safeName), buffer)
    vpkFiles.push(safeName)
    totalBytes = buffer.length
  }

  // If archive had nested non-standard layout or was a simulated stub, ensure at least 1 valid .vpk
  if (vpkFiles.length === 0) {
    const slug = metadata.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 32)
    const fallbackName = `${slug || 'custom_mod'}_dir.vpk`
    const stub = buffer.length > 0 && lower.endsWith('.vpk') ? buffer : createStubVpkBuffer(metadata.name)
    fs.writeFileSync(path.join(modDir, fallbackName), stub)
    vpkFiles.push(fallbackName)
    totalBytes = stub.length
  }

  const existingIdx = state.installedMods.findIndex(
    (m) => m.id === modId || (metadata.remoteId && m.remoteId === metadata.remoteId),
  )

  const installedMod: InstalledMod = {
    id: existingIdx >= 0 ? state.installedMods[existingIdx].id : modId,
    remoteId: metadata.remoteId,
    name: metadata.name,
    author: metadata.author || 'Community Author',
    category: metadata.category || 'Skins',
    hero: metadata.hero ?? null,
    version: '1.0.0',
    description: metadata.description || 'Installed via Deadlock Mod Shell.',
    imageUrl: metadata.imageUrl ?? null,
    remoteUrl: metadata.remoteUrl ?? null,
    vpkFiles,
    sizeBytes: totalBytes,
    installedAt: new Date().toISOString(),
    source: metadata.source,
  }

  if (existingIdx >= 0) {
    state.installedMods[existingIdx] = installedMod
  } else {
    state.installedMods.unshift(installedMod)
  }

  // Enable in active profile (and enforce singleSkinPerHero if configured!)
  const profile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  if (profile) {
    if (
      state.singleSkinPerHero &&
      installedMod.hero &&
      installedMod.category.toLowerCase().includes('skin')
    ) {
      const conflictingIds = state.installedMods
        .filter(
          (m) =>
            m.id !== installedMod.id &&
            m.hero === installedMod.hero &&
            m.category.toLowerCase().includes('skin'),
        )
        .map((m) => m.id)
      profile.enabledModIds = profile.enabledModIds.filter(
        (id) => !conflictingIds.includes(id),
      )
      profile.heroSkinMap[installedMod.hero] = installedMod.id
    }

    if (!profile.enabledModIds.includes(installedMod.id)) {
      profile.enabledModIds.unshift(installedMod.id)
    }
    if (!profile.loadOrder.includes(installedMod.id)) {
      profile.loadOrder.unshift(installedMod.id)
    }
  }

  saveState(state)
  syncProfileToDisk(state)
  return installedMod
}

export function generateCrosshairConsoleString(c: CrosshairConfig): string {
  return [
    `citadel_crosshair_color_r ${c.color.r}`,
    `citadel_crosshair_color_g ${c.color.g}`,
    `citadel_crosshair_color_b ${c.color.b}`,
    `citadel_crosshair_pip_outline_border ${c.pipBorder ? 1 : 0}`,
    `citadel_crosshair_pip_gap_static ${c.pipGapStatic}`,
    `citadel_crosshair_pip_opacity ${c.pipOpacity}`,
    `citadel_crosshair_pip_width ${c.width}`,
    `citadel_crosshair_pip_height ${c.height}`,
    `citadel_crosshair_pip_gap ${c.gap}`,
    `citadel_crosshair_dot_opacity ${c.dotOpacity}`,
    `citadel_crosshair_dot_outline_opacity ${c.dotOutlineOpacity}`,
  ].join('; ')
}

export function writeCrosshairToAutoexec(
  state: ShellState,
  crosshair: CrosshairConfig,
): { ok: boolean; path: string; content: string } {
  const { autoexecPath } = resolveEffectivePaths(state)
  fs.mkdirSync(path.dirname(autoexecPath), { recursive: true })

  const START_MARKER = '// --- BEGIN DEADLOCK MOD SHELL CROSSHAIR ---'
  const END_MARKER = '// --- END DEADLOCK MOD SHELL CROSSHAIR ---'

  const lines = generateCrosshairConsoleString(crosshair)
    .split('; ')
    .join('\n')
  const managedBlock = `${START_MARKER}\n${lines}\n${END_MARKER}`

  let existing = ''
  if (fs.existsSync(autoexecPath)) {
    existing = fs.readFileSync(autoexecPath, 'utf8')
  } else {
    existing = DEFAULT_AUTOEXEC_CONTENT
  }

  const blockRegex = new RegExp(
    `${START_MARKER}[\\s\\S]*?${END_MARKER}`,
    'm',
  )
  let updated: string
  if (blockRegex.test(existing)) {
    updated = existing.replace(blockRegex, managedBlock)
  } else {
    updated = `${existing.trimEnd()}\n\n${managedBlock}\n`
  }

  fs.writeFileSync(autoexecPath, updated, 'utf8')
  state.crosshair = crosshair
  saveState(state)

  return { ok: true, path: autoexecPath, content: updated }
}
