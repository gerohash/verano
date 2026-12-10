import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Camera,
  Film,
  FolderOpen,
  Loader2,
  MapPin,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react'
import {
  ARCHIVE_CATEGORIES,
  ARCHIVE_MAX_BUCKET_FILE_SIZE,
  formatFileSize,
  type ArchiveCategory,
  type ArchiveDraft,
  type ArchiveMediaType,
} from '../../data/archive'
import {
  defaultMapIconForCategory,
  mapIconOption,
  mapIconSrc,
} from '../../data/map'
import { cn } from '../../lib/cn'
import { compressImageForArchive } from '../../lib/image'
import { isAllowedMediaType } from '../../lib/supabaseMedia'
import { ProgressBar } from '../ui/ProgressBar'
import { PhotoLocationPicker } from '../map/PhotoLocationPicker'
import { ModalShell } from '../ui/ModalShell'
import { ARCHIVE_CATEGORY_VISUALS } from './archiveMeta'

interface SelectedArchiveFile {
  id: string
  file: File
  name: string
  size: number
  mimeType: string
  type: ArchiveMediaType
  relativePath?: string
}

export interface ArchiveUploadBatchResult {
  uploaded: number
  failed: number
  total: number
  cancelled: boolean
  errors: string[]
}

interface ArchiveUploadModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (draft: ArchiveDraft) => Promise<void>
  onBatchComplete?: (result: ArchiveUploadBatchResult) => void
}

interface UploadProgress {
  completed: number
  total: number
  currentName: string
  failed: number
}

const inputClass =
  'w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12.5px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20 disabled:cursor-not-allowed disabled:opacity-50'

const UPLOAD_BATCH_SIZE = 2

function newSelectedId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `archive-file-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function fileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}:${file.webkitRelativePath ?? ''}`
}

function fileBaseName(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export function ArchiveUploadModal({
  open,
  onClose,
  onSubmit,
  onBatchComplete,
}: ArchiveUploadModalProps) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<ArchiveCategory>('Aventuras')
  const [selectedFiles, setSelectedFiles] = useState<SelectedArchiveFile[]>([])
  const [skippedCount, setSkippedCount] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [cancelRequested, setCancelRequested] = useState(false)
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [locationEnabled, setLocationEnabled] = useState(false)
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)
  const [locationLabel, setLocationLabel] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)
  const cancelRef = useRef(false)

  const photoCount = selectedFiles.filter((item) => item.type === 'Foto').length
  const videoCount = selectedFiles.length - photoCount
  const totalSize = selectedFiles.reduce((sum, item) => sum + item.size, 0)
  const isBatch = selectedFiles.length > 1
  const progressPercent =
    progress && progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0

  const photoMapIcon = defaultMapIconForCategory(category)
  const photoMapOption = mapIconOption(photoMapIcon)

  useEffect(() => {
    if (!open) return
    const input = folderInputRef.current
    if (!input) return
    input.setAttribute('webkitdirectory', '')
    input.setAttribute('directory', '')
  }, [open])

  useEffect(() => {
    if (!open) return

    setTitle('')
    setCategory('Aventuras')
    setSelectedFiles([])
    setSkippedCount(0)
    setDragActive(false)
    setUploading(false)
    setCancelRequested(false)
    cancelRef.current = false
    setProgress(null)
    setFormError(null)
    setLocationEnabled(false)
    setLat(null)
    setLng(null)
    setLocationLabel('')
  }, [open])

  function resetLocation() {
    setLocationEnabled(false)
    setLat(null)
    setLng(null)
    setLocationLabel('')
  }

  function addFiles(files: FileList | File[] | null | undefined) {
    if (!files || uploading) return

    const incoming = Array.from(files)
    if (incoming.length === 0) return

    const valid: SelectedArchiveFile[] = []
    let skipped = 0

    for (const file of incoming) {
      const isImage = file.type.startsWith('image/')
      const isVideo = file.type.startsWith('video/')

      if (!isImage && !isVideo) {
        skipped += 1
        continue
      }

      if (!isAllowedMediaType(file.type)) {
        skipped += 1
        continue
      }

      if (isVideo && file.size > ARCHIVE_MAX_BUCKET_FILE_SIZE) {
        skipped += 1
        continue
      }

      valid.push({
        id: newSelectedId(),
        file,
        name: file.name,
        size: file.size,
        mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
        type: isVideo ? 'Video' : 'Foto',
        relativePath: file.webkitRelativePath || undefined,
      })
    }

    if (valid.length === 0) {
      setFormError(
        skipped > 0
          ? `${skipped} archivo${skipped === 1 ? '' : 's'} no válido${
              skipped === 1 ? '' : 's'
            }. Usá JPG, PNG, WebP, GIF, MP4, WebM o MOV, y videos de hasta 50 MB.`
          : 'No pudimos leer los archivos elegidos.',
      )
      return
    }

    setSelectedFiles((current) => {
      const seen = new Set(current.map((item) => fileKey(item.file)))
      const next = [...current]

      for (const item of valid) {
        const key = fileKey(item.file)
        if (seen.has(key)) continue
        seen.add(key)
        next.push(item)
      }

      return next
    })

    if (skipped > 0) {
      setSkippedCount((current) => current + skipped)
    }

    setFormError(null)

    if (!title.trim()) {
      const folderName = valid
        .map((item) => item.relativePath?.split('/')[0])
        .find(Boolean)

      if (folderName) {
        setTitle(folderName.slice(0, 64))
      } else if (valid.length === 1) {
        const baseName = fileBaseName(valid[0].name).slice(0, 64)
        if (baseName) setTitle(baseName)
      }
    }

    if (
      !selectedFiles.some((item) => item.type === 'Foto') &&
      !valid.some((item) => item.type === 'Foto')
    ) {
      resetLocation()
    }
  }

  function removeFile(id: string) {
    if (uploading) return

    const next = selectedFiles.filter((item) => item.id !== id)
    setSelectedFiles(next)
    if (!next.some((item) => item.type === 'Foto')) resetLocation()
  }

  function clearFiles() {
    if (uploading) return
    setSelectedFiles([])
    setSkippedCount(0)
    setFormError(null)
    resetLocation()
  }

  function handleRequestClose() {
    if (uploading) {
      cancelRef.current = true
      setCancelRequested(true)
      return
    }

    onClose()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (uploading) return

    setFormError(null)

    if (selectedFiles.length === 0) {
      setFormError('Elegí una foto, un video o una carpeta para subir.')
      return
    }

    const baseTitle = title.trim()
    if (baseTitle.length < 3) {
      setFormError('Poné un título base de al menos 3 caracteres.')
      return
    }

    const withLocation = photoCount > 0 && locationEnabled
    if (withLocation && (lat === null || lng === null)) {
      setFormError(
        'Marcá el punto en el mapa o usá “Mi ubicación actual” para ubicar las fotos.',
      )
      return
    }

    const tasks = selectedFiles.map((selected, index) => {
      if (!isBatch) {
        return { selected, title: baseTitle.slice(0, 64) }
      }

      const suffix = ` #${index + 1}`
      const titleBase = baseTitle.slice(0, Math.max(1, 64 - suffix.length))
      return { selected, title: `${titleBase}${suffix}` }
    })

    setUploading(true)
    setCancelRequested(false)
    cancelRef.current = false
    setProgress({
      completed: 0,
      total: tasks.length,
      currentName: tasks[0]?.selected.name ?? '',
      failed: 0,
    })

    let completed = 0
    let failed = 0
    const errors: string[] = []

    try {
      for (let start = 0; start < tasks.length; start += UPLOAD_BATCH_SIZE) {
        if (cancelRef.current) break

        const batch = tasks.slice(start, start + UPLOAD_BATCH_SIZE)
        setProgress({
          completed,
          total: tasks.length,
          currentName: batch[0]?.selected.name ?? '',
          failed,
        })

        const results = await Promise.allSettled(
          batch.map(async (task) => {
            if (cancelRef.current) return

            let uploadFile = task.selected.file

            if (task.selected.type === 'Foto') {
              uploadFile = await compressImageForArchive(task.selected.file)
            }

            if (uploadFile.size > ARCHIVE_MAX_BUCKET_FILE_SIZE) {
              throw new Error(
                `“${task.selected.name}” supera el límite de 50 MB del bucket.`,
              )
            }

            await onSubmit({
              title: task.title,
              type: task.selected.type,
              category,
              fileName: uploadFile.name,
              mimeType: uploadFile.type || task.selected.mimeType,
              fileSize: uploadFile.size,
              file: uploadFile,
              ...(task.selected.type === 'Foto' &&
              withLocation &&
              lat !== null &&
              lng !== null
                ? {
                    lat,
                    lng,
                    locationLabel: locationLabel.trim() || 'Cipolletti',
                  }
                : {}),
            })
          }),
        )

        let batchCompleted = 0
        let batchFailed = 0

        for (const result of results) {
          if (result.status === 'fulfilled') {
            completed += 1
            batchCompleted += 1
          } else {
            failed += 1
            batchFailed += 1
            errors.push(
              errorMessage(result.reason, 'No pudimos subir un archivo.'),
            )
          }
        }

        setProgress({
          completed,
          total: tasks.length,
          currentName:
            tasks[start + UPLOAD_BATCH_SIZE]?.selected.name ??
            (completed >= tasks.length ? 'Listo' : ''),
          failed,
        })

        if (batchFailed > 0 && batchCompleted === 0 && cancelRef.current) break
      }
    } catch (error) {
      failed = Math.min(tasks.length, failed + 1)
      errors.push(errorMessage(error, 'No pudimos procesar la subida.'))
    } finally {
      const wasCancelled = cancelRef.current
      setUploading(false)
      setCancelRequested(false)
      setProgress(null)
      cancelRef.current = false

      onBatchComplete?.({
        uploaded: completed,
        failed,
        total: tasks.length,
        cancelled: wasCancelled,
        errors,
      })

      if (wasCancelled || completed > 0) {
        onClose()
      } else {
        setFormError(
          errors[0] ?? 'No pudimos subir los archivos. Intentá de nuevo.',
        )
      }
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={handleRequestClose}
      labelledBy="archive-upload-title"
      className="max-w-[680px] overflow-hidden"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[90vh]">
        <header className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="eyebrow text-gold/80">Archivo del verano</p>
            <h2
              id="archive-upload-title"
              className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              Subir archivos
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              Sumá fotos, videos o una carpeta completa. Las fotos se comprimen
              automáticamente antes de subirse.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Cerrar"
            className="icon-btn -mr-1 -mt-1 shrink-0"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {progress && (
              <div className="rounded-xl border border-gold/30 bg-gold/[0.06] p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="inline-flex items-center gap-2 text-[12px] font-semibold text-white">
                    <Loader2 size={13} className="animate-spin text-gold" />
                    Subiendo {Math.min(progress.completed + 1, progress.total)} de{' '}
                    {progress.total}...
                  </p>
                  <span className="text-[10px] font-semibold text-gold">
                    {progressPercent}%
                  </span>
                </div>
                <ProgressBar
                  value={progressPercent}
                  label="Progreso de subida del Archivo"
                  className="mt-2"
                />
                <p className="mt-1.5 truncate text-[10px] text-muted">
                  {progress.currentName || 'Procesando archivos…'}
                  {progress.failed > 0
                    ? ` · ${progress.failed} fallido${progress.failed === 1 ? '' : 's'}`
                    : ''}
                </p>
                {cancelRequested && (
                  <p className="mt-1 text-[10px] font-medium text-gold-soft">
                    Cancelando al terminar el lote actual…
                  </p>
                )}
              </div>
            )}

            <div
              onDragOver={(event) => {
                event.preventDefault()
                if (!uploading) setDragActive(true)
              }}
              onDragLeave={(event) => {
                event.preventDefault()
                setDragActive(false)
              }}
              onDrop={(event) => {
                event.preventDefault()
                setDragActive(false)
                addFiles(event.dataTransfer.files)
              }}
              className={cn(
                'rounded-xl border border-dashed px-5 py-6 text-center transition',
                dragActive
                  ? 'border-gold/60 bg-gold/[0.05]'
                  : 'border-line bg-[#0a0f19] hover:border-gold/40',
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="sr-only"
                onChange={(event) => {
                  addFiles(event.target.files)
                  event.target.value = ''
                }}
              />
              <input
                ref={folderInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="sr-only"
                onChange={(event) => {
                  addFiles(event.target.files)
                  event.target.value = ''
                }}
              />

              <span
                className={cn(
                  'mx-auto flex h-11 w-11 items-center justify-center rounded-xl border transition',
                  dragActive
                    ? 'border-gold/50 bg-gold/10 text-gold'
                    : 'border-line bg-[#111622] text-gold',
                )}
              >
                <UploadCloud size={20} strokeWidth={1.6} />
              </span>
              <p className="mt-3 text-[12.5px] font-medium text-white">
                Arrastrá tus archivos o elegí una opción
              </p>
              <p className="mt-1 text-[10px] text-muted">
                Solo imágenes y videos válidos · Videos de hasta 50 MB
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-[#111622] px-3 text-[11px] font-medium text-fog transition hover:border-gold/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UploadCloud size={13} strokeWidth={1.9} />
                  Elegir archivos
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => folderInputRef.current?.click()}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-[#111622] px-3 text-[11px] font-medium text-fog transition hover:border-gold/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FolderOpen size={13} strokeWidth={1.9} />
                  📁 Subir carpeta
                </button>
              </div>
            </div>

            {selectedFiles.length > 0 && (
              <section className="rounded-xl border border-line/80 bg-[#0b101b] p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-semibold text-white">
                      {selectedFiles.length} archivo
                      {selectedFiles.length === 1 ? '' : 's'} detectado
                      {selectedFiles.length === 1 ? '' : 's'}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {photoCount} foto{photoCount === 1 ? '' : 's'} · {videoCount}{' '}
                      video{videoCount === 1 ? '' : 's'} ·{' '}
                      {formatFileSize(totalSize)} en total
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearFiles}
                    disabled={uploading}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[10px] font-medium text-muted transition hover:border-[#4a2a24] hover:text-[#e2a297] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 size={11} strokeWidth={1.9} />
                    Limpiar
                  </button>
                </div>

                <ul className="mt-2.5 max-h-36 space-y-1 overflow-y-auto pr-1">
                  {selectedFiles.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2 rounded-lg border border-line/60 bg-[#070a12] px-2.5 py-1.5"
                    >
                      {item.type === 'Video' ? (
                        <Film
                          size={12}
                          strokeWidth={1.8}
                          className="shrink-0 text-gold"
                        />
                      ) : (
                        <Camera
                          size={12}
                          strokeWidth={1.8}
                          className="shrink-0 text-[#7cb8e8]"
                        />
                      )}
                      <span className="min-w-0 flex-1 truncate text-[10.5px] text-fog">
                        {item.relativePath || item.name}
                      </span>
                      <span className="shrink-0 text-[9.5px] text-muted">
                        {formatFileSize(item.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
                        disabled={uploading}
                        aria-label={`Quitar ${item.name}`}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <X size={11} strokeWidth={2.2} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {skippedCount > 0 && (
              <p className="rounded-lg border border-gold/20 bg-gold/[0.05] px-3 py-2 text-[10px] leading-relaxed text-gold-soft/90">
                Se omitieron {skippedCount} archivo
                {skippedCount === 1 ? '' : 's'} no válido
                {skippedCount === 1 ? '' : 's'} o videos de más de 50 MB.
              </p>
            )}

            <div>
              <label htmlFor="archive-title" className="eyebrow mb-2 block">
                {isBatch ? 'Título base del lote' : 'Nombre del archivo'}
              </label>
              <input
                id="archive-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={64}
                autoFocus
                disabled={uploading}
                placeholder={isBatch ? 'Ej. Viaje' : 'Ej. Atardecer en la playa'}
                className={cn(inputClass, 'h-11')}
              />
              <p className="mt-1.5 text-[9.5px] text-muted">
                {isBatch
                  ? `Se guardarán como “${title.trim() || 'Viaje'} #1”, “${
                      title.trim() || 'Viaje'
                    } #2”, etc.`
                  : 'Este es el nombre que se va a ver en la galería.'}
              </p>
            </div>

            <fieldset disabled={uploading}>
              <legend className="eyebrow mb-2">
                Etiqueta / categoría del lote
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ARCHIVE_CATEGORIES.map((option) => {
                  const visual = ARCHIVE_CATEGORY_VISUALS[option]
                  const Icon = visual.icon
                  const active = category === option
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(option)}
                      disabled={uploading}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[11.5px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
                        active
                          ? 'border-warmLine bg-warm text-gold'
                          : 'border-line bg-[#0b101b] text-fog hover:border-[#2a3648] hover:text-white',
                      )}
                    >
                      <Icon
                        size={14}
                        strokeWidth={1.8}
                        style={{ color: active ? visual.tone : undefined }}
                        className={active ? undefined : 'text-muted'}
                      />
                      {option}
                      {active && (
                        <span
                          className="ml-auto h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: visual.tone }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 text-[9.5px] text-muted">
                La fecha, el autor y esta etiqueta se aplican a todo el lote.
              </p>
            </fieldset>

            {photoCount > 0 && (
              <section className="rounded-xl border border-line/80 bg-[#0b101b] p-3.5">
                <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-line/60 bg-[#070a12] px-2.5 py-2">
                  <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Ícono en el mapa
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-medium"
                    style={{
                      color: photoMapOption.color,
                      borderColor: `${photoMapOption.color}40`,
                      backgroundColor: `${photoMapOption.color}12`,
                    }}
                  >
                    <img
                      src={mapIconSrc(photoMapIcon)}
                      alt=""
                      className="h-4 w-4 object-contain"
                      draggable={false}
                    />
                    {photoMapOption.label}
                  </span>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={locationEnabled}
                    disabled={uploading}
                    onChange={(event) => {
                      setLocationEnabled(event.target.checked)
                      if (!event.target.checked) {
                        setLat(null)
                        setLng(null)
                        setLocationLabel('')
                      }
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#e5c158]"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[12px] font-medium text-white">
                      <MapPin size={12} strokeWidth={2} className="text-gold" />
                      Marcar ubicación de las fotos en el mapa de Cipolletti
                    </span>
                    <span className="mt-0.5 block text-[10px] leading-relaxed text-muted">
                      Opcional. Se aplica solo a las fotos del lote
                      {videoCount > 0 ? '; los videos se suben sin ubicación' : ''}.
                    </span>
                  </span>
                </label>

                {locationEnabled && (
                  <div className="mt-3 border-t border-line/60 pt-3">
                    <PhotoLocationPicker
                      lat={lat}
                      lng={lng}
                      locationLabel={locationLabel}
                      icon={photoMapIcon}
                      onPick={(nextLat, nextLng) => {
                        setLat(nextLat)
                        setLng(nextLng)
                        setFormError(null)
                      }}
                      onLocationLabelChange={setLocationLabel}
                    />
                  </div>
                )}
              </section>
            )}

            <p className="rounded-lg border border-line/80 bg-[#0b101b] px-3 py-2.5 text-[9.5px] leading-relaxed text-muted">
              Las fotos se comprimen en el navegador con Canvas: lado máximo 1920
              px y calidad 0.8. Los archivos se suben al bucket privado{' '}
              <span className="text-fog">archive</span> de Supabase en lotes de 2.
            </p>

            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-[#4a2a24] bg-[#2a1a17]/60 px-3 py-2 text-[11px] text-[#e2a297]"
              >
                {formError}
              </p>
            )}
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-line/70 bg-[#0e1420] px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={handleRequestClose}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              {uploading
                ? cancelRequested
                  ? 'Cancelando…'
                  : 'Cancelar subida'
                : 'Cancelar'}
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="btn-gold h-10 px-4 disabled:cursor-wait disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Subiendo…
                </>
              ) : (
                <>
                  <Upload size={15} strokeWidth={2} />
                  {isBatch
                    ? `Subir ${selectedFiles.length} archivos`
                    : 'Subir archivo'}
                </>
              )}
            </button>
          </footer>
        </form>
      </div>
    </ModalShell>
  )
}
