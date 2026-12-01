import { useEffect, useState } from 'react'
import {
  Check,
  Download,
  ExternalLink,
  FileArchive,
  Heart,
  Sparkles,
  X,
} from 'lucide-react'
import { api } from '../api'
import { formatBytes, formatCompactNumber } from '../constants'
import type { CatalogMod, ModDownloadEntry } from '../types'

interface ModDetailModalProps {
  mod: CatalogMod | null
  isInstalled: boolean
  installing: boolean
  onClose: () => void
  onInstall: (mod: CatalogMod, mode: 'real' | 'stub') => void
}

export function ModDetailModal({
  mod,
  isInstalled,
  installing,
  onClose,
  onInstall,
}: ModDetailModalProps) {
  const [downloads, setDownloads] = useState<ModDownloadEntry[]>([])
  const [loadingDl, setLoadingDl] = useState(false)
  const [selectedImageIdx, setSelectedImageIdx] = useState(0)

  useEffect(() => {
    setSelectedImageIdx(0)
    setDownloads([])
    if (!mod?.remoteId) return
    let cancelled = false
    setLoadingDl(true)
    api
      .getModDownloads(mod.remoteId)
      .then((res) => {
        if (!cancelled) setDownloads(res.downloads)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDl(false)
      })
    return () => {
      cancelled = true
    }
  }, [mod])

  if (!mod) return null

  const activeImg = mod.images[selectedImageIdx]

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid hsl(var(--border))',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="eyebrow">{mod.hero || mod.category}</span>
              {isInstalled && <span className="tag-chip installed">Installed</span>}
            </div>
            <h2 style={{ fontSize: 20, marginTop: 3 }}>{mod.name}</h2>
          </div>
          <button
            id="btn-close-mod-modal"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {activeImg && (
          <div style={{ background: 'hsl(var(--bg))', borderBottom: '1px solid hsl(var(--border))' }}>
            <img
              src={activeImg}
              alt={mod.name}
              style={{
                width: '100%',
                maxHeight: 300,
                objectFit: 'cover',
                display: 'block',
              }}
            />
            {mod.images.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  padding: '8px 14px',
                  overflowX: 'auto',
                }}
              >
                {mod.images.slice(0, 6).map((img, idx) => (
                  <button
                    key={img}
                    onClick={() => setSelectedImageIdx(idx)}
                    style={{
                      padding: 0,
                      border:
                        idx === selectedImageIdx
                          ? '2px solid hsl(var(--primary))'
                          : '1px solid hsl(var(--border))',
                      borderRadius: 5,
                      overflow: 'hidden',
                      width: 64,
                      height: 40,
                      cursor: 'pointer',
                      background: 'transparent',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={img}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 13,
              color: 'hsl(var(--fg-muted))',
            }}
          >
            <span>
              By <strong style={{ color: 'hsl(var(--fg))' }}>{mod.author}</strong>
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }} className="mono">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Download size={13} /> {formatCompactNumber(mod.downloadCount)}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Heart size={13} /> {formatCompactNumber(mod.likes)}
              </span>
              {mod.remoteUrl && (
                <a
                  href={mod.remoteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-sm"
                >
                  <ExternalLink size={12} /> GameBanana
                </a>
              )}
            </div>
          </div>

          <p style={{ whiteSpace: 'pre-line', color: 'hsl(var(--fg) / 0.9)', lineHeight: 1.6 }}>
            {mod.description || 'No description provided by author.'}
          </p>

          <div
            className="surface"
            style={{
              padding: '12px 14px',
              background: 'hsl(var(--bg))',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--fg-muted))' }}>
              Archive Files ({loadingDl ? 'checking...' : downloads.length})
            </div>
            {downloads.length === 0 && !loadingDl ? (
              <div style={{ fontSize: 12.5, color: 'hsl(var(--fg-muted))' }}>
                Direct archive metadata unavailable or offline — instant VPK staging available below.
              </div>
            ) : (
              downloads.map((dl) => (
                <div
                  key={dl.url}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 12.5,
                  }}
                  className="mono"
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <FileArchive size={13} /> {dl.name}
                  </span>
                  <span style={{ color: 'hsl(var(--fg-muted))' }}>{formatBytes(dl.size)}</span>
                </div>
              ))
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              paddingTop: 6,
              flexWrap: 'wrap',
            }}
          >
            <button
              id="btn-modal-stage-stub"
              className="btn"
              disabled={installing}
              onClick={() => onInstall(mod, 'stub')}
              title="Instantly create a lightweight test VPK v2 stub in citadel/addons without downloading a large archive"
            >
              <Sparkles size={14} />
              <span>Quick Stage Stub VPK</span>
            </button>
            <button
              id="btn-modal-install-real"
              className="btn btn-primary"
              disabled={installing}
              onClick={() => onInstall(mod, 'real')}
            >
              {isInstalled ? <Check size={14} /> : <Download size={14} />}
              <span>
                {installing
                  ? 'Installing...'
                  : isInstalled
                    ? 'Reinstall & Sync Mod'
                    : 'Download & Install Mod'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
