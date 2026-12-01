import { useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FolderPlus,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import { formatBytes } from '../constants'
import type { DiskStatus, InstalledMod, ModProfile, NavSection, ShellState } from '../types'

interface LibraryViewProps {
  state: ShellState
  disk: DiskStatus
  busy: boolean
  onNavigate: (nav: NavSection) => void
  onToggleMod: (modId: string) => void
  onReorderMods: (nextOrder: string[]) => void
  onUninstallMod: (modId: string) => void
  onCreateProfile: (name: string, description: string, cloneFromId?: string) => void
  onDeleteProfile: (profileId: string) => void
  onImportProfileJson: (profile: Partial<ModProfile>) => void
  onImportUnmanaged: () => void
}

export function LibraryView({
  state,
  disk,
  busy,
  onNavigate,
  onToggleMod,
  onReorderMods,
  onUninstallMod,
  onCreateProfile,
  onDeleteProfile,
  onImportProfileJson,
  onImportUnmanaged,
}: LibraryViewProps) {
  const [creatingProfile, setCreatingProfile] = useState(false)
  const [newProfileName, setNewProfileName] = useState('')
  const [cloneCurrent, setCloneCurrent] = useState(true)
  const profileImportRef = useRef<HTMLInputElement | null>(null)

  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]

  // Sort installedMods according to activeProfile.loadOrder
  const orderedMods: InstalledMod[] = []
  const seen = new Set<string>()
  if (activeProfile) {
    for (const id of activeProfile.loadOrder) {
      const m = state.installedMods.find((inst) => inst.id === id)
      if (m && !seen.has(m.id)) {
        orderedMods.push(m)
        seen.add(m.id)
      }
    }
  }
  for (const m of state.installedMods) {
    if (!seen.has(m.id)) orderedMods.push(m)
  }

  // Map modId -> deployed pakNN_dir.vpk from live disk status
  const deployedMap = new Map<string, string[]>()
  for (const p of disk.deployedPaks) {
    if (p.modId) {
      const list = deployedMap.get(p.modId) ?? []
      list.push(p.pakFile)
      deployedMap.set(p.modId, list)
    }
  }

  const moveMod = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= orderedMods.length) return
    const nextIds = orderedMods.map((m) => m.id)
    const [moved] = nextIds.splice(index, 1)
    nextIds.splice(target, 0, moved)
    onReorderMods(nextIds)
  }

  const handleExportProfile = () => {
    if (!activeProfile) return
    const blob = new Blob([JSON.stringify(activeProfile, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeProfile.name.toLowerCase().replace(/\s+/g, '-')}-profile.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mods Library & Load Order</h1>
          <p className="page-subtitle">
            Priority order controls which <code className="mono">pakNN_dir.vpk</code> slot each mod
            receives in <code className="mono">game/citadel/addons</code>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="btn-new-profile"
            className="btn"
            onClick={() => setCreatingProfile((v) => !v)}
          >
            <Plus size={14} /> New Profile
          </button>
          <button
            id="btn-export-profile"
            className="btn"
            onClick={handleExportProfile}
            title="Export active profile loadout to JSON"
          >
            <Download size={14} /> Export Profile
          </button>
          <input
            ref={profileImportRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (!f) return
              f.text().then((txt) => {
                try {
                  onImportProfileJson(JSON.parse(txt))
                } catch {
                  // invalid JSON ignored
                }
              })
              e.target.value = ''
            }}
          />
          <button
            id="btn-import-profile"
            className="btn"
            onClick={() => profileImportRef.current?.click()}
          >
            <Upload size={14} /> Import JSON
          </button>
          {state.profiles.length > 1 && activeProfile && (
            <button
              id="btn-delete-profile"
              className="btn btn-danger"
              onClick={() => onDeleteProfile(activeProfile.id)}
              title="Delete active profile"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {creatingProfile && (
        <div
          className="surface surface-padded"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <input
            id="input-new-profile-name"
            className="input"
            placeholder="Profile name (e.g. Tournament Clean, Stream Skins)..."
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={cloneCurrent}
              onChange={(e) => setCloneCurrent(e.target.checked)}
            />
            <Copy size={13} /> Copy active mods
          </label>
          <button
            id="btn-confirm-create-profile"
            className="btn btn-primary"
            onClick={() => {
              if (!newProfileName.trim()) return
              onCreateProfile(
                newProfileName.trim(),
                'Custom personal loadout',
                cloneCurrent ? activeProfile?.id : undefined,
              )
              setNewProfileName('')
              setCreatingProfile(false)
            }}
          >
            Create & Switch
          </button>
        </div>
      )}

      {disk.unmanagedVpks.length > 0 && (
        <div className="banner-notice">
          <div>
            Found <strong>{disk.unmanagedVpks.length}</strong> unmanaged VPK file(s) in{' '}
            <code className="mono">citadel/addons</code>:{' '}
            <span className="mono">{disk.unmanagedVpks.join(', ')}</span>
          </div>
          <button
            id="btn-import-unmanaged"
            className="btn btn-sm btn-primary"
            disabled={busy}
            onClick={onImportUnmanaged}
          >
            <FolderPlus size={13} /> Import into Library
          </button>
        </div>
      )}

      {orderedMods.length === 0 ? (
        <div className="surface surface-padded" style={{ textAlign: 'center', padding: 44 }}>
          <h3 style={{ fontSize: 18 }}>Your library is empty</h3>
          <p style={{ color: 'hsl(var(--fg-muted))', marginTop: 6, marginBottom: 16 }}>
            Install mods from the Store or drag & drop local <code className="mono">.vpk</code>{' '}
            archives.
          </p>
          <button className="btn btn-primary" onClick={() => onNavigate('store')}>
            Browse Mods Store
          </button>
        </div>
      ) : (
        <div className="library-list">
          {orderedMods.map((mod, idx) => {
            const enabled = activeProfile?.enabledModIds.includes(mod.id) ?? false
            const paks = deployedMap.get(mod.id)

            return (
              <div
                key={mod.id}
                className={`library-row ${enabled ? '' : 'disabled'}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    className={`switch ${enabled ? 'on' : ''}`}
                    onClick={() => onToggleMod(mod.id)}
                    aria-label={`Toggle ${mod.name}`}
                    disabled={busy}
                  >
                    <span className="switch-knob" />
                  </button>
                  <div className="pak-slot" title="Assigned VPK slot in game/citadel/addons">
                    {enabled && paks?.length
                      ? paks.join(', ')
                      : enabled
                        ? 'Pending sync'
                        : 'Disabled'}
                  </div>
                </div>

                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 }}>
                      {mod.name}
                    </span>
                    <span className="tag-chip">{mod.hero || mod.category}</span>
                    <span
                      className="mono"
                      style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}
                    >
                      {formatBytes(mod.sizeBytes)} · {mod.vpkFiles.join(', ')}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: 'hsl(var(--fg-muted))',
                      marginTop: 2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    By {mod.author} — {mod.description}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    className="icon-btn"
                    disabled={busy || idx === 0}
                    onClick={() => moveMod(idx, -1)}
                    title="Higher load priority (lower pak number)"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    disabled={busy || idx === orderedMods.length - 1}
                    onClick={() => moveMod(idx, 1)}
                    title="Lower load priority (higher pak number)"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>

                <div>
                  <button
                    className="btn btn-sm btn-danger"
                    disabled={busy}
                    onClick={() => onUninstallMod(mod.id)}
                    title="Delete staged VPK and remove from all profiles"
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
