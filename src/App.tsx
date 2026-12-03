import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Info } from 'lucide-react'
import { api } from './api'
import { ModDetailModal } from './components/ModDetailModal'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { CrosshairView } from './pages/CrosshairView'
import { DashboardView } from './pages/DashboardView'
import { DispatchView } from './pages/DispatchView'
import { HeroHubView } from './pages/HeroHubView'
import { ItemsMetaView } from './pages/ItemsMetaView'
import { LeaderboardsView } from './pages/LeaderboardsView'
import { LibraryView } from './pages/LibraryView'
import { PlayerTrackerView } from './pages/PlayerTrackerView'
import { SettingsView } from './pages/SettingsView'
import { SkinsView } from './pages/SkinsView'
import { StoreView } from './pages/StoreView'
import { ThemesView } from './pages/ThemesView'
import { TimersReferenceView } from './pages/TimersReferenceView'
import { applyThemeToDocument } from './themes'
import type {
  AppPayload,
  CatalogMod,
  CrosshairConfig,
  CustomThemeTokens,
  DiskStatus,
  DispatchPayload,
  HeroMetaRow,
  ModProfile,
  NavSection,
  SavedPlayerRef,
  ShellState,
  UpstreamTelemetry,
} from './types'

interface ToastMsg {
  id: number
  text: string
  kind: 'success' | 'info'
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [storeHeroFilter, setStoreHeroFilter] = useState('')
  const [selectedHeroId, setSelectedHeroId] = useState<number | null>(null)
  const [inspectAccountId, setInspectAccountId] = useState<number | null>(null)

  const [state, setState] = useState<ShellState | null>(null)
  const [disk, setDisk] = useState<DiskStatus | null>(null)
  const [telemetry, setTelemetry] = useState<UpstreamTelemetry | null>(null)

  const [catalog, setCatalog] = useState<CatalogMod[]>([])
  const [catalogSource, setCatalogSource] = useState<'live' | 'cache' | 'fallback'>('cache')
  const [loadingCatalog, setLoadingCatalog] = useState(false)

  const [heroMeta, setHeroMeta] = useState<HeroMetaRow[]>([])
  const [loadingHeroMeta, setLoadingHeroMeta] = useState(false)

  const [dispatch, setDispatch] = useState<DispatchPayload | null>(null)
  const [loadingDispatch, setLoadingDispatch] = useState(false)

  const [selectedMod, setSelectedMod] = useState<CatalogMod | null>(null)
  const [installingId, setInstallingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [toasts, setToasts] = useState<ToastMsg[]>([])

  const pushToast = useCallback((text: string, kind: 'success' | 'info' = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev.slice(-3), { id, text, kind }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const applyPayload = useCallback(
    (payload: AppPayload, toastMessage?: string) => {
      setState(payload.state)
      setDisk(payload.disk)
      applyThemeToDocument(payload.state.activeThemeId, payload.state.customThemes)
      if (toastMessage || payload.message) {
        pushToast((toastMessage || payload.message)!)
      }
    },
    [pushToast],
  )

  const loadCatalog = useCallback(async (refresh = false) => {
    setLoadingCatalog(true)
    try {
      const res = await api.getCatalog(refresh)
      setCatalog(res.mods)
      setCatalogSource(res.source)
    } catch {
      // keep existing catalog
    } finally {
      setLoadingCatalog(false)
    }
  }, [])

  const loadHeroMeta = useCallback(async (refresh = false) => {
    setLoadingHeroMeta(true)
    try {
      const res = await api.getHeroMeta(refresh)
      setHeroMeta(res.heroes)
    } catch {
      // keep existing meta
    } finally {
      setLoadingHeroMeta(false)
    }
  }, [])

  const loadDispatch = useCallback(async (refresh = false) => {
    setLoadingDispatch(true)
    try {
      const res = await api.getDispatch(refresh)
      setDispatch(res)
    } catch {
      // keep existing dispatch
    } finally {
      setLoadingDispatch(false)
    }
  }, [])

  const loadTelemetry = useCallback(async () => {
    try {
      const res = await api.getUpstreamHealth()
      setTelemetry(res)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    api
      .getState()
      .then((res) => {
        setState(res.state)
        setDisk(res.disk)
        applyThemeToDocument(res.state.activeThemeId, res.state.customThemes)
      })
      .catch((err) => pushToast(String(err), 'info'))
    loadCatalog(false)
    loadHeroMeta(false)
    loadDispatch(false)
    loadTelemetry()
  }, [loadCatalog, loadHeroMeta, loadDispatch, loadTelemetry, pushToast])

  const handleNavigate = (nav: NavSection, heroFilter = '') => {
    setStoreHeroFilter(heroFilter)
    if (nav !== 'heroes') {
      setSelectedHeroId(null)
    }
    setActiveNav(nav)
  }

  const handleOpenHeroDossier = (heroId: number) => {
    setSelectedHeroId(heroId)
    setActiveNav('heroes')
  }

  const handleInspectPlayer = (accountId: number) => {
    setInspectAccountId(accountId)
    setActiveNav('player')
  }

  const runAction = async (fn: () => Promise<AppPayload>, customMsg?: string) => {
    setBusy(true)
    try {
      const res = await fn()
      applyPayload(res, customMsg)
    } catch (err) {
      pushToast(err instanceof Error ? err.message : String(err), 'info')
    } finally {
      setBusy(false)
    }
  }

  const handleInstallMod = async (mod: CatalogMod, mode: 'real' | 'stub' = 'real') => {
    setInstallingId(mod.id)
    try {
      const res = await api.installCatalogMod(mod, mode)
      applyPayload(res)
      setSelectedMod(null)
    } catch (err) {
      pushToast(err instanceof Error ? err.message : String(err), 'info')
    } finally {
      setInstallingId(null)
    }
  }

  const handleUploadLocalFile = async (file: File) => {
    setBusy(true)
    try {
      const res = await api.uploadLocalMod(file, {})
      applyPayload(res)
    } catch (err) {
      pushToast(err instanceof Error ? err.message : String(err), 'info')
    } finally {
      setBusy(false)
    }
  }

  const handleLaunchVanilla = async () => {
    setBusy(true)
    try {
      const res = await api.setGameinfoMode('vanilla')
      applyPayload(
        res,
        res.disk.isSandbox
          ? 'Sandbox gameinfo.gi reset to clean Vanilla (citadel/addons stripped).'
          : 'Reset gameinfo.gi to Vanilla & invoking steam://rungameid/1422450',
      )
      if (!res.disk.isSandbox) {
        window.location.href = 'steam://rungameid/1422450'
      }
    } catch (err) {
      pushToast(String(err), 'info')
    } finally {
      setBusy(false)
    }
  }

  const handleLaunchModded = async () => {
    setBusy(true)
    try {
      const res = await api.setGameinfoMode('modded')
      applyPayload(
        res,
        res.disk.isSandbox
          ? `Deployed ${res.disk.deployedPaks.length} VPK(s) & patched Sandbox gameinfo.gi!`
          : `Deployed ${res.disk.deployedPaks.length} VPK(s) & launching steam://rungameid/1422450`,
      )
      if (!res.disk.isSandbox) {
        window.location.href = 'steam://rungameid/1422450'
      }
    } catch (err) {
      pushToast(String(err), 'info')
    } finally {
      setBusy(false)
    }
  }

  const handleEquipHeroSkin = async (hero: string, modId: string | null) => {
    if (!state) return
    const activeProfile =
      state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
    if (!activeProfile) return

    if (modId) {
      await runAction(
        () => api.toggleMod(modId, true),
        `Equipped ${hero} skin & synced addons.`,
      )
    } else {
      const equippedForHero = state.installedMods.find(
        (m) =>
          m.hero?.toLowerCase() === hero.toLowerCase() &&
          activeProfile.enabledModIds.includes(m.id),
      )
      if (equippedForHero) {
        await runAction(
          () => api.toggleMod(equippedForHero.id, false),
          `Reverted ${hero} to default Valve model.`,
        )
      }
    }
  }

  const handleSelectTheme = (themeId: string) => {
    if (!state) return
    applyThemeToDocument(themeId, state.customThemes)
    runAction(() => api.updateSettings({ activeThemeId: themeId }), 'Applied theme.')
  }

  const handleSaveCustomThemes = (
    nextThemes: CustomThemeTokens[],
    activateId?: string,
  ) => {
    const patch: Partial<ShellState> = { customThemes: nextThemes }
    if (activateId) patch.activeThemeId = activateId
    runAction(() => api.updateSettings(patch), 'Updated custom themes.')
  }

  const handleSaveCrosshair = (next: CrosshairConfig, writeAutoexec: boolean) => {
    runAction(() => api.saveCrosshair(next, writeAutoexec))
  }

  if (!state || !disk) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: 'hsl(var(--fg-muted))',
          fontFamily: 'var(--font-mono)',
        }}
      >
        OPENING THE CURSED APPLE COMMAND LEDGER...
      </div>
    )
  }

  const selectedModInstalled = selectedMod
    ? state.installedMods.some(
        (m) =>
          m.id === selectedMod.id ||
          (selectedMod.remoteId && m.remoteId === selectedMod.remoteId),
      )
    : false

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setSelectedHeroId(null)
          handleNavigate(nav, '')
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        state={state}
        disk={disk}
      />

      <div className="main-column">
        <TopBar
          state={state}
          disk={disk}
          telemetry={telemetry}
          busy={busy}
          onActivateProfile={(id) => runAction(() => api.activateProfile(id))}
          onSyncAddons={() => runAction(() => api.syncAddons())}
          onLaunchVanilla={handleLaunchVanilla}
          onLaunchModded={handleLaunchModded}
          onRefreshTelemetry={loadTelemetry}
        />

        <main className="page-scroll">
          {activeNav === 'dashboard' && (
            <DashboardView
              state={state}
              disk={disk}
              catalog={catalog}
              heroMeta={heroMeta}
              dispatch={dispatch}
              installingId={installingId}
              onNavigate={handleNavigate}
              onOpenHeroDossier={handleOpenHeroDossier}
              onSelectMod={setSelectedMod}
              onQuickInstall={(mod) => handleInstallMod(mod, 'real')}
            />
          )}

          {activeNav === 'dispatch' && (
            <DispatchView
              dispatch={dispatch}
              loading={loadingDispatch}
              onRefresh={() => loadDispatch(true)}
              onOpenHeroDossier={handleOpenHeroDossier}
            />
          )}

          {activeNav === 'player' && (
            <PlayerTrackerView
              state={state}
              initialAccountId={inspectAccountId}
              onPinAccount={(acc: SavedPlayerRef | null) =>
                runAction(() => api.pinAccount(acc))
              }
              onSaveWatchlist={(acc: SavedPlayerRef) =>
                runAction(() => api.saveWatchlistPlayer(acc))
              }
              onRemoveWatchlist={(id: number) =>
                runAction(() => api.removeWatchlistPlayer(id))
              }
              onOpenHeroDossier={(heroId) => handleOpenHeroDossier(heroId)}
              onNavigate={handleNavigate}
            />
          )}

          {activeNav === 'heroes' && (
            <HeroHubView
              state={state}
              heroMeta={heroMeta}
              loadingMeta={loadingHeroMeta}
              selectedHeroId={selectedHeroId}
              catalog={catalog}
              installingId={installingId}
              onSelectHeroId={setSelectedHeroId}
              onRefreshMeta={() => loadHeroMeta(true)}
              onEquipHeroSkin={handleEquipHeroSkin}
              onInstallMod={(mod) => handleInstallMod(mod, 'real')}
              onSaveHeroNote={(heroName, matchupNotes, customBuildItems) =>
                runAction(() =>
                  api.saveHeroNote(heroName, matchupNotes, customBuildItems),
                )
              }
            />
          )}

          {activeNav === 'items' && <ItemsMetaView />}

          {activeNav === 'leaderboards' && (
            <LeaderboardsView
              heroMeta={heroMeta}
              onInspectPlayer={handleInspectPlayer}
              onSaveWatchlist={(acc) =>
                runAction(() => api.saveWatchlistPlayer(acc))
              }
            />
          )}

          {activeNav === 'timers' && <TimersReferenceView />}

          {activeNav === 'store' && (
            <StoreView
              key={storeHeroFilter}
              state={state}
              catalog={catalog}
              catalogSource={catalogSource}
              loadingCatalog={loadingCatalog}
              installingId={installingId}
              initialHeroFilter={storeHeroFilter}
              onRefreshCatalog={() => loadCatalog(true)}
              onSelectMod={setSelectedMod}
              onQuickInstall={(mod) => handleInstallMod(mod, 'real')}
              onUploadLocalFile={handleUploadLocalFile}
            />
          )}

          {activeNav === 'library' && (
            <LibraryView
              state={state}
              disk={disk}
              busy={busy}
              onNavigate={handleNavigate}
              onToggleMod={(id) => runAction(() => api.toggleMod(id))}
              onReorderMods={(order) =>
                runAction(() => api.reorderMods(order), 'Updated VPK load order.')
              }
              onUninstallMod={(id) => runAction(() => api.uninstallMod(id))}
              onCreateProfile={(name, desc, cloneId) =>
                runAction(() => api.createProfile(name, desc, cloneId))
              }
              onDeleteProfile={(id) =>
                runAction(() => api.deleteProfile(id), 'Deleted profile.')
              }
              onImportProfileJson={(p: Partial<ModProfile>) =>
                runAction(() => api.importProfile(p), 'Imported profile JSON.')
              }
              onImportUnmanaged={() => runAction(() => api.importUnmanaged())}
            />
          )}

          {activeNav === 'skins' && (
            <SkinsView
              state={state}
              busy={busy}
              onToggleSingleSkinRule={(next) =>
                runAction(() => api.updateSettings({ singleSkinPerHero: next }))
              }
              onEquipHeroSkin={handleEquipHeroSkin}
              onBrowseHeroInStore={(hero) => handleNavigate('store', hero)}
              onNavigate={handleNavigate}
            />
          )}

          {activeNav === 'crosshairs' && (
            <CrosshairView
              crosshair={state.crosshair}
              autoexecPath={disk.autoexecPath}
              busy={busy}
              onSaveCrosshair={handleSaveCrosshair}
            />
          )}

          {activeNav === 'themes' && (
            <ThemesView
              state={state}
              onSelectTheme={handleSelectTheme}
              onSaveCustomThemes={handleSaveCustomThemes}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              state={state}
              disk={disk}
              busy={busy}
              onUpdateSettings={(patch) => runAction(() => api.updateSettings(patch))}
              onSetGameinfoMode={(mode) => runAction(() => api.setGameinfoMode(mode))}
              onBackupGameinfo={() => runAction(() => api.backupGameinfo())}
              onRestoreGameinfo={() => runAction(() => api.restoreGameinfo())}
              onClearAddons={() => runAction(() => api.clearAddons())}
              onSaveRawGameinfo={async (content) => {
                await runAction(() => api.saveRawGameinfo(content))
              }}
            />
          )}
        </main>
      </div>

      <ModDetailModal
        mod={selectedMod}
        isInstalled={selectedModInstalled}
        installing={Boolean(selectedMod && installingId === selectedMod.id)}
        onClose={() => setSelectedMod(null)}
        onInstall={handleInstallMod}
      />

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className="toast-item">
              {t.kind === 'success' ? (
                <CheckCircle2
                  size={16}
                  style={{ color: 'hsl(var(--success))', flexShrink: 0, marginTop: 1 }}
                />
              ) : (
                <Info
                  size={16}
                  style={{ color: 'hsl(var(--primary))', flexShrink: 0, marginTop: 1 }}
                />
              )}
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
