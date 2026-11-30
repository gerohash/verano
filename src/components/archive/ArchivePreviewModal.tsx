import { AlertCircle, Camera, Download, Film, MapPin, Trash2, X } from 'lucide-react'
import {
  formatArchiveFullDate,
  formatFileSize,
  type ArchiveItem,
} from '../../data/archive'
import {
  defaultMapIconForCategory,
  mapIconOption,
  mapIconSrc,
} from '../../data/map'
import type { User } from '../../data/users'
import { Avatar } from '../ui/Avatar'
import { ModalShell } from '../ui/ModalShell'

interface ArchivePreviewModalProps {
  item: ArchiveItem | null
  author: User | undefined
  onClose: () => void
  onDownload: (item: ArchiveItem) => void
  /** Se omite cuando el usuario no es el autor ni el administrador. */
  onDelete?: (item: ArchiveItem) => void
}

export function ArchivePreviewModal({
  item,
  author,
  onClose,
  onDownload,
  onDelete,
}: ArchivePreviewModalProps) {
  if (!item) return null

  const mapIcon = defaultMapIconForCategory(item.category)
  const mapOption = mapIconOption(mapIcon)
  const isVideo = item.type === 'Video' || item.mimeType.startsWith('video/')
  const TypeIcon = isVideo ? Film : Camera
  const extension = item.fileName.split('.').pop()?.toUpperCase() ?? item.type
  const authorName = author?.name ?? 'Alguien'

  return (
    <ModalShell
      open
      onClose={onClose}
      labelledBy="archive-preview-title"
      className="max-w-5xl overflow-hidden"
    >
      <div className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto sm:max-h-[calc(100dvh-3rem)]">
        <header className="flex items-start justify-between gap-3 border-b border-line/70 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="eyebrow text-gold/80">Recuerdo del verano</p>
            <h2
              id="archive-preview-title"
              className="mt-1 line-clamp-2 text-[18px] font-semibold leading-tight tracking-[-0.015em] text-white sm:text-[20px]"
            >
              {item.title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(item)}
                aria-label="Eliminar recuerdo"
                title="Eliminar"
                className="-mt-1 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-muted transition hover:border-[#4a2a24] hover:bg-[#2a1a17] hover:text-[#e2a297] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2a297]/50"
              >
                <Trash2 size={16} strokeWidth={1.8} />
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor"
              className="icon-btn -mr-1 -mt-1 shrink-0"
              autoFocus
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="flex min-h-[220px] items-center justify-center bg-[#070b12] px-2 py-3 sm:px-4 sm:py-5">
          {item.publicUrl ? (
            isVideo ? (
              <video
                key={item.id}
                src={item.publicUrl}
                controls
                playsInline
                autoPlay
                controlsList="nodownload"
                className="mx-auto max-h-[80vh] w-full max-w-4xl rounded-lg bg-black object-contain"
              >
                Tu navegador no puede reproducir este video.
              </video>
            ) : (
              <img
                key={item.id}
                src={item.publicUrl}
                alt={item.title}
                className="mx-auto max-h-[80vh] w-auto max-w-full rounded-lg object-contain"
              />
            )
          ) : (
            <div className="flex max-w-sm flex-col items-center px-5 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-[#111622] text-muted">
                <AlertCircle size={20} strokeWidth={1.6} />
              </span>
              <p className="mt-3 text-[13px] font-medium text-white">
                No pudimos cargar el archivo
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                El recuerdo puede tener solo metadatos o el enlace firmado puede
                haber vencido. Probá descargarlo desde el botón de abajo.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4 border-t border-line/70 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.14em]"
              style={{
                color: mapOption.color,
                borderColor: `${mapOption.color}40`,
                backgroundColor: `${mapOption.color}12`,
              }}
            >
              <img
                src={mapIconSrc(mapIcon)}
                alt=""
                className="h-3.5 w-3.5 object-contain"
                draggable={false}
              />
              {item.category}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-[#111622] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-fog">
              <TypeIcon size={10} strokeWidth={1.9} />
              {item.type}
            </span>
            <span className="rounded-full border border-line bg-[#111622] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
              {extension}
            </span>
            <span className="rounded-full border border-line bg-[#111622] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
              {formatFileSize(item.fileSize)}
            </span>
            {(item.locationLabel ||
              (typeof item.lat === 'number' &&
                typeof item.lng === 'number')) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff2a85]/25 bg-[#ff2a85]/[0.08] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-[#ff8abc]">
                <MapPin size={10} strokeWidth={1.9} />
                {item.locationLabel || 'En el mapa'}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2.5">
              {author ? (
                <Avatar user={author} size="xs" />
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-line text-[10px] font-semibold text-muted">
                  ?
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[11px] leading-snug text-muted">
                  Subido por <span className="text-fog">{authorName}</span>
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  {formatArchiveFullDate(item.createdAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDownload(item)}
              className="btn-gold h-9 w-full shrink-0 px-3.5 text-[12px] sm:w-auto"
            >
              <Download size={14} strokeWidth={2} />
              Descargar
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  )
}
