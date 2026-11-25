import { useEffect, useMemo, useState } from 'react'
import {
  Archive,
  Camera,
  CheckCircle2,
  ChevronDown,
  Download,
  Film,
  Plus,
  Sparkles,
} from 'lucide-react'
import { ArchiveCard } from '../components/archive/ArchiveCard'
import { ArchivePreviewModal } from '../components/archive/ArchivePreviewModal'
import { ArchiveUploadModal } from '../components/archive/ArchiveUploadModal'
import { PageHeader } from '../components/layout/PageHeader'
import { useArchive } from '../context/ArchiveContext'
import { useAuth } from '../context/AuthContext'
import {
  ARCHIVE_CATEGORIES,
  formatArchiveFullDate,
  formatFileSize,
  type ArchiveCategory,
  type ArchiveDraft,
  type ArchiveItem,
} from '../data/archive'
import { getUser } from '../data/users'
import { createSignedDownloadUrl } from '../lib/supabaseMedia'
import { cn } from '../lib/cn'

type ArchiveFilter = 'Todas' | ArchiveCategory
type ArchiveSort = 'recent' | 'oldest'

const FILTERS: ArchiveFilter[] = ['Todas', ...ARCHIVE_CATEGORIES]

export default function ArchivePage() {
  const { user } = useAuth()
  const { archive, addArchiveItem } = useArchive()
  const [filter, setFilter] = useState<ArchiveFilter>('Todas')
  const [sort, setSort] = useState<ArchiveSort>('recent')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [previewItem, setPreviewItem] = useState<ArchiveItem | null>(null)
  const [toast, setToast] = useState<string | null>(null)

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

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  async function handleSubmit(draft: ArchiveDraft) {
    if (!user) return
    await addArchiveItem(draft, user.id)
    setFilter('Todas')
    setSort('recent')
    setUploadOpen(false)
    setToast('Archivo subido al verano.')
  }

  async function handleDownload(item: ArchiveItem, authorName: string) {
    if (item.storagePath) {
      const signed =
        (await createSignedDownloadUrl(item.storagePath, item.fileName)) ??
        item.publicUrl

      if (!signed) {
        setToast('No pudimos generar el enlace de descarga.')
        return
      }

      const anchor = document.createElement('a')
      anchor.href = signed
      anchor.download = item.fileName || 'recuerdo'
      anchor.target = '_blank'
      anchor.rel = 'noopener noreferrer'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setToast('Descarga iniciada.')
      return
    }

    const lines = [
      'verano. — Archivo del verano',
      '==============================',
      '',
      `Nombre: ${item.title}`,
      `Tipo: ${item.type}`,
      `Categoría: ${item.category}`,
      `Archivo original: ${item.fileName}`,
      `Tamaño: ${formatFileSize(item.fileSize)}`,
      `Autor: ${authorName}`,
      `Fecha: ${formatArchiveFullDate(item.createdAt)}`,
      '',
      'Este recuerdo fue migrado solo con metadatos. El archivo binario',
      'no estaba disponible en el almacenamiento local anterior.',
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${item.fileName.replace(/\.[^.]+$/, '') || 'recuerdo'}-verano.txt`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast('Descarga de metadatos iniciada.')
  }

  return (
    <div className="animate-fade-up pb-2">
      <PageHeader
        title="Archivo"
        subtitle="El banco de recuerdos del verano. Fotos y videos para revivir y armar el documental."
        actions={
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="btn-gold h-10 w-full px-4 sm:w-auto"
          >
            <Plus size={15} strokeWidth={2.2} />
            Subir Archivo
          </button>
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
      />

      <ArchivePreviewModal
        item={previewItem}
        author={previewItem ? getUser(previewItem.authorId) : undefined}
        onClose={() => setPreviewItem(null)}
        onDownload={handleDownload}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[80] flex items-center gap-2 rounded-xl border border-line bg-[#111622] px-4 py-3 text-[12px] text-white shadow-2xl animate-soft-in"
        >
          {toast.startsWith('Descarga') ? (
            <Download size={15} strokeWidth={1.8} className="text-mint" />
          ) : (
            <CheckCircle2 size={15} strokeWidth={1.8} className="text-mint" />
          )}
          {toast}
        </div>
      )}
    </div>
  )
}
