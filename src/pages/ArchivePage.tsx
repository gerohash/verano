import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Archive,
  Camera,
  CheckCircle2,
  ChevronDown,
  Download,
  Film,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react'
import { ArchiveCard } from '../components/archive/ArchiveCard'
import { ArchivePreviewModal } from '../components/archive/ArchivePreviewModal'
import {
  ArchiveUploadModal,
  type ArchiveUploadBatchResult,
} from '../components/archive/ArchiveUploadModal'
import { DeleteArchiveModal } from '../components/archive/DeleteArchiveModal'
import { PageHeader } from '../components/layout/PageHeader'
import { useArchive } from '../context/ArchiveContext'
import { useAuth } from '../context/AuthContext'
import {
  ARCHIVE_CATEGORIES,
  type ArchiveCategory,
  type ArchiveDraft,
  type ArchiveItem,
} from '../data/archive'
import { getUser } from '../data/users'
import { downloadArchiveItem } from '../lib/archiveDownload'
import { cn } from '../lib/cn'

type ArchiveFilter = 'Todas' | ArchiveCategory
type ArchiveSort = 'recent' | 'oldest'
type ArchiveToastKind = 'success' | 'error' | 'download' | 'info'

interface ArchiveToast {
  message: string
  kind: ArchiveToastKind
}

interface BulkProgress {
  current: number
  total: number
}

const FILTERS: ArchiveFilter[] = ['Todas', ...ARCHIVE_CATEGORIES]
const BULK_DOWNLOAD_DELAY_MS = 400

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export default function ArchivePage() {
  const { user, isAdmin } = useAuth()
  const { archive, addArchiveItem, deleteArchiveItem } = useArchive()
  const [filter, setFilter] = useState<ArchiveFilter>('Todas')
  const [sort, setSort] = useState<ArchiveSort>('recent')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [previewItem, setPreviewItem] = useState<ArchiveItem | null>(null)
  const [deletingItem, setDeletingItem] = useState<ArchiveItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [bulkProgress, setBulkProgress] = useState<BulkProgress | null>(null)
  const [toast, setToast] = useState<ArchiveToast | null>(null)
  const bulkAbortRef = useRef<AbortController | null>(null)
  const bulkCancelledRef = useRef(false)
  const bulkRunningRef = useRef(false)
  const deletingRef = useRef(false)

  const visibleItems = useMemo(() => {
    const filtered =
      filter === 'Todas'
        ? archive
        : archive.filter((item) => item.category === filter)

    return [...filtered].sort((a, b) => {
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      return sort === 'recent' ? -diff : diff
    })
  }, [archive, filter, sort])

  const photoCount = visibleItems.filter((item) => item.type === 'Foto').length
  const videoCount = visibleItems.filter((item) => item.type === 'Video').length
  const toastTone =
    toast?.kind === 'error'
      ? 'border-[#4a2a24] bg-[#201513] text-[#f0c4bc]'
      : 'border-line bg-[#111622] text-white'
  const toastIconTone =
    toast?.kind === 'error'
      ? 'text-[#e2a297]'
      : toast?.kind === 'download' || toast?.kind === 'info'
        ? 'text-gold'
        : 'text-mint'

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    return () => {
      bulkCancelledRef.current = true
      bulkRunningRef.current = false
      bulkAbortRef.current?.abort()
    }
  }, [])

  function showToast(message: string, kind: ArchiveToastKind = 'success') {
    setToast({ message, kind })
  }

  function canDelete(item: ArchiveItem): boolean {
    if (!user) return false
    return isAdmin || item.authorId === user.id || item.authorId === user.profileId
  }

  async function handleSubmit(draft: ArchiveDraft) {
    if (!user) throw new Error('No hay una sesión activa.')
    await addArchiveItem(draft, user.id)
  }

  function handleBatchComplete(result: ArchiveUploadBatchResult) {
    setFilter('Todas')
    setSort('recent')

    if (result.cancelled) {
      showToast(
        `Subida cancelada. ${result.uploaded} de ${result.total} archivos subidos.`,
        'info',
      )
      return
    }

    if (result.failed > 0) {
      showToast(
        `Subida completada: ${result.uploaded} de ${result.total}. ${result.failed} no se pudieron subir.`,
        'error',
      )
      return
    }

    showToast(
      `${result.uploaded} archivo${result.uploaded === 1 ? '' : 's'} subido${
        result.uploaded === 1 ? '' : 's'
      } al verano.`,
    )
  }

  async function handleDownload(item: ArchiveItem) {
    try {
      const result = await downloadArchiveItem(item, {
        authorName: getUser(item.authorId)?.name,
      })

      showToast(
        result === 'file'
          ? 'Descarga iniciada.'
          : 'Descarga de metadatos iniciada.',
        'download',
      )
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return

      showToast(
        error instanceof Error
          ? error.message
          : 'No pudimos descargar el archivo.',
        'error',
      )
    }
  }

  function requestDelete(item: ArchiveItem) {
    if (!canDelete(item)) {
      showToast(
        'Solo el autor o el administrador puede eliminar este recuerdo.',
        'error',
      )
      return
    }

    // Evitamos dos modales abiertos a la vez; la confirmación toma el control.
    setPreviewItem(null)
    setDeletingItem(item)
  }

  async function handleConfirmDelete() {
    if (!deletingItem || deletingRef.current) return

    deletingRef.current = true
    setDeleting(true)

    try {
      await deleteArchiveItem(deletingItem)
      setDeletingItem(null)
      showToast('Recuerdo eliminado.')
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'No pudimos eliminar el recuerdo.',
        'error',
      )
    } finally {
      deletingRef.current = false
      setDeleting(false)
    }
  }

  function cancelBulkDownload() {
    bulkCancelledRef.current = true
    bulkAbortRef.current?.abort()
  }

  async function handleDownloadAll() {
    if (bulkRunningRef.current || visibleItems.length === 0) return

    const items = [...visibleItems]
    const controller = new AbortController()

    bulkRunningRef.current = true
    bulkAbortRef.current = controller
    bulkCancelledRef.current = false
    setToast(null)
    setBulkProgress({ current: 0, total: items.length })

    let completed = 0
    let failed = 0

    try {
      for (let index = 0; index < items.length; index += 1) {
        if (bulkCancelledRef.current) break

        setBulkProgress({ current: index + 1, total: items.length })

        try {
          await downloadArchiveItem(items[index], {
            authorName: getUser(items[index].authorId)?.name,
            signal: controller.signal,
          })
          completed += 1
        } catch (error) {
          if (controller.signal.aborted || bulkCancelledRef.current) break
          failed += 1
        }

        if (index < items.length - 1) {
          await wait(BULK_DOWNLOAD_DELAY_MS)
        }
      }

      if (bulkCancelledRef.current) {
        showToast(
          `Descarga cancelada. ${completed} de ${items.length} archivos descargados.`,
          'info',
        )
      } else if (failed > 0) {
        showToast(
          `Descarga completada: ${completed} de ${items.length}. ${failed} no se pudieron descargar.`,
          'error',
        )
      } else {
        showToast(
          `Descarga completa: ${completed} archivo${completed === 1 ? '' : 's'}.`,
          'download',
        )
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        showToast(
          error instanceof Error
            ? error.message
            : 'No pudimos completar la descarga.',
          'error',
        )
      }
    } finally {
      bulkRunningRef.current = false
      bulkAbortRef.current = null
      bulkCancelledRef.current = false
      setBulkProgress(null)
    }
  }

  return (
    <div className="animate-fade-up pb-2">
      <PageHeader
        title="Archivo"
        subtitle="El banco de recuerdos del verano. Fotos y videos para revivir y armar el documental."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-gold h-10 w-full px-4 sm:w-auto"
            >
              <Plus size={15} strokeWidth={2.2} />
              Subir Archivo
            </button>

            {bulkProgress ? (
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <button
                  type="button"
                  disabled
                  aria-live="polite"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-warmLine bg-warm px-3.5 text-[11.5px] font-medium text-gold disabled:cursor-wait disabled:opacity-100 sm:flex-none"
                >
                  <Loader2 size={14} className="animate-spin" />
                  Descargando {bulkProgress.current} / {bulkProgress.total}...
                </button>
                <button
                  type="button"
                  onClick={cancelBulkDownload}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-panel px-3 text-[11.5px] font-medium text-fog transition hover:border-[#2a3648] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                >
                  <X size={13} strokeWidth={2.2} />
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleDownloadAll()}
                disabled={visibleItems.length === 0}
                title="Descargar los recuerdos visibles con el filtro actual"
                aria-label="Descargar todos los recuerdos visibles"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line bg-panel px-4 text-[12px] font-medium text-fog transition hover:border-[#2a3648] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                <Download size={14} strokeWidth={1.9} />
                Descargar todo
              </button>
            )}
          </div>
        }
      />

      <div className="mt-7 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar archivo">
          {FILTERS.map((option) => {
            const active = filter === option
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option)}
                className={cn(
                  'rounded-full border px-4 py-2 text-[12px] font-medium transition',
                  active
                    ? 'border-warmLine bg-warm text-gold'
                    : 'border-line bg-panel text-fog hover:border-[#2a3648] hover:text-white',
                )}
              >
                {option}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="archive-sort"
            className="shrink-0 text-[10px] font-medium uppercase tracking-[0.16em] text-muted"
          >
            Ordenar por
          </label>
          <div className="relative min-w-[190px]">
            <select
              id="archive-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as ArchiveSort)}
              className="h-9 w-full appearance-none rounded-lg border border-line bg-panel pl-3 pr-9 text-[11.5px] text-fog transition hover:border-[#2a3648] focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20"
            >
              <option value="recent">Más recientes primero</option>
              <option value="oldest">Más antiguos primero</option>
            </select>
            <ChevronDown
              size={14}
              strokeWidth={1.8}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
            />
          </div>
        </div>
      </div>

      <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[11px] text-muted">
          <span className="font-medium text-fog">
            {filter === 'Todas' ? 'Todos los recuerdos' : `Recuerdos de ${filter}`}
          </span>
          <span className="text-white/25">·</span>
          <span>{visibleItems.length}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <Camera size={12} strokeWidth={1.8} className="text-[#7cb8e8]" />
            {photoCount} fotos
          </span>
          <span className="flex items-center gap-1.5">
            <Film size={12} strokeWidth={1.8} className="text-gold" />
            {videoCount} videos
          </span>
        </div>
      </div>

      {visibleItems.length > 0 ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleItems.map((item) => (
            <ArchiveCard
              key={item.id}
              item={item}
              author={getUser(item.authorId)}
              onOpen={setPreviewItem}
              onDownload={(archiveItem) => void handleDownload(archiveItem)}
              onDelete={canDelete(item) ? requestDelete : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-panel/40 px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-[#111622] text-gold">
            <Sparkles size={20} strokeWidth={1.6} />
          </span>
          <h2 className="mt-4 text-[17px] font-semibold text-white">
            No hay recuerdos en esta vista
          </h2>
          <p className="mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-muted">
            {filter === 'Todas'
              ? 'El archivo está esperando su primer recuerdo.'
              : `Todavía no hay fotos ni videos en ${filter}.`}
          </p>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="btn-gold mt-5 h-10 px-4"
          >
            <Plus size={15} strokeWidth={2.2} />
            Subir Archivo
          </button>
        </div>
      )}

      <footer className="mt-8 flex flex-col gap-2 text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>
          Mostrando {visibleItems.length} de {archive.length} recuerdos
        </span>
        <span className="flex items-center gap-1.5">
          <Archive size={12} strokeWidth={1.8} className="text-gold" />
          El archivo crece cada vez que sumás un recuerdo.
        </span>
      </footer>

      <ArchiveUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSubmit={handleSubmit}
        onBatchComplete={handleBatchComplete}
      />

      <ArchivePreviewModal
        item={previewItem}
        author={previewItem ? getUser(previewItem.authorId) : undefined}
        onClose={() => setPreviewItem(null)}
        onDownload={(item) => void handleDownload(item)}
        onDelete={
          previewItem && canDelete(previewItem) ? requestDelete : undefined
        }
      />

      <DeleteArchiveModal
        item={deletingItem}
        busy={deleting}
        onClose={() => {
          if (!deleting) setDeletingItem(null)
        }}
        onConfirm={() => void handleConfirmDelete()}
      />

      {toast && (
        <div
          role="status"
          className={cn(
            'fixed right-3 top-3 z-[2200] flex w-[calc(100vw-1.5rem)] max-w-sm items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[12px] shadow-2xl backdrop-blur-xl animate-toast-in sm:right-6 sm:top-6',
            toastTone,
          )}
        >
          {toast.kind === 'error' ? (
            <AlertCircle size={15} strokeWidth={1.9} className={toastIconTone} />
          ) : toast.kind === 'download' || toast.kind === 'info' ? (
            <Download size={15} strokeWidth={1.9} className={toastIconTone} />
          ) : (
            <CheckCircle2 size={15} strokeWidth={1.9} className={toastIconTone} />
          )}
          <p className="min-w-0 flex-1 leading-relaxed">{toast.message}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Cerrar notificación"
            className="-mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-current opacity-50 transition hover:bg-white/[0.06] hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
