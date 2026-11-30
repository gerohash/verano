import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Camera, MapPin, UploadCloud, X } from 'lucide-react'
import {
  ARCHIVE_CATEGORIES,
  formatFileSize,
  type ArchiveCategory,
  type ArchiveDraft,
} from '../../data/archive'
import {
  defaultMapIconForCategory,
  mapIconOption,
  mapIconSrc,
} from '../../data/map'
import { cn } from '../../lib/cn'
import { isAllowedMediaType } from '../../lib/supabaseMedia'
import { ModalShell } from '../ui/ModalShell'
import { PhotoLocationPicker } from './PhotoLocationPicker'

interface MapPhotoFormModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (draft: ArchiveDraft) => Promise<void>
}

const inputClass =
  'w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12.5px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20'

export function MapPhotoFormModal({
  open,
  onClose,
  onSubmit,
}: MapPhotoFormModalProps) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<ArchiveCategory>('Aventuras')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)
  const [locationLabel, setLocationLabel] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const mapIcon = defaultMapIconForCategory(category)
  const mapOption = mapIconOption(mapIcon)

  const previewUrl = useMemo(
    () => (selectedFile ? URL.createObjectURL(selectedFile) : null),
    [selectedFile],
  )

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    if (!open) return

    setTitle('')
    setCategory('Aventuras')
    setSelectedFile(null)
    setLat(null)
    setLng(null)
    setLocationLabel('')
    setDragActive(false)
    setSubmitting(false)
    setFormError(null)
  }, [open])

  function handleFile(file: File | undefined) {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setFormError('Para el mapa elegí una foto (JPG, PNG, WebP o GIF).')
      return
    }

    if (!isAllowedMediaType(file.type)) {
      setFormError('Formato no soportado. Usá JPG, PNG, WebP o GIF.')
      return
    }

    setSelectedFile(file)
    setFormError(null)

    if (!title.trim()) {
      const baseName = file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()

      if (baseName) setTitle(baseName.slice(0, 64))
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    if (!selectedFile) {
      setFormError('Elegí una foto para sumar al mapa.')
      return
    }

    const cleanTitle = title.trim()
    if (cleanTitle.length < 3) {
      setFormError('Poné un nombre de al menos 3 caracteres.')
      return
    }

    if (lat === null || lng === null) {
      setFormError('Marcá el punto exacto en el mapa o usá “Mi ubicación actual”.')
      return
    }

    setSubmitting(true)

    try {
      await onSubmit({
        title: cleanTitle,
        type: 'Foto',
        category,
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'image/jpeg',
        fileSize: selectedFile.size,
        file: selectedFile,
        lat,
        lng,
        locationLabel: locationLabel.trim() || 'Cipolletti',
      })
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'No pudimos guardar la foto en el mapa.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="map-photo-form-title"
      className="max-w-[660px] overflow-hidden"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[92vh]">
        <header className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="eyebrow flex items-center gap-1.5 text-gold/80">
              <MapPin size={11} strokeWidth={2} />
              Mapa de Cipolletti
            </p>
            <h2
              id="map-photo-form-title"
              className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              Añadir foto al mapa
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              La foto se guarda en el Mapa y también en el Archivo del verano.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="icon-btn -mr-1 -mt-1 shrink-0"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            <label
              onDragOver={(event) => {
                event.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={(event) => {
                event.preventDefault()
                setDragActive(false)
              }}
              onDrop={(event) => {
                event.preventDefault()
                setDragActive(false)
                handleFile(event.dataTransfer.files?.[0])
              }}
              className={cn(
                'relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed px-5 py-5 text-center transition',
                dragActive
                  ? 'border-gold/60 bg-gold/[0.05]'
                  : 'border-line bg-[#0a0f19] hover:border-gold/40 hover:bg-white/[0.015]',
              )}
            >
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  handleFile(file)
                }}
              />

              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="Vista previa de la foto"
                    className="h-[176px] w-full rounded-lg object-cover"
                  />
                  <span className="mt-2.5 block max-w-full truncate text-[12px] font-medium text-white">
                    {selectedFile?.name}
                  </span>
                  <span className="mt-1 text-[10px] text-muted">
                    {selectedFile ? formatFileSize(selectedFile.size) : ''} · Cambiar foto
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-xl border transition',
                      dragActive
                        ? 'border-gold/50 bg-gold/10 text-gold'
                        : 'border-line bg-[#111622] text-gold',
                    )}
                  >
                    <UploadCloud size={20} strokeWidth={1.6} />
                  </span>
                  <span className="mt-3 text-[12px] font-medium text-white">
                    Arrastrá una foto o elegila acá
                  </span>
                  <span className="mt-1 text-[10px] text-muted">
                    JPG, PNG, WebP o GIF
                  </span>
                </>
              )}
            </label>

            <div>
              <label htmlFor="map-photo-title" className="eyebrow mb-2 block">
                Título de la foto
              </label>
              <input
                id="map-photo-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={64}
                autoFocus
                placeholder="Ej. Atardecer en el río"
                className={cn(inputClass, 'h-11')}
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label htmlFor="map-photo-category" className="eyebrow block">
                  Etiqueta / categoría
                </label>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-medium"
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
                  Mapa · {mapOption.label}
                </span>
              </div>
              <select
                id="map-photo-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as ArchiveCategory)
                }
                className={cn(inputClass, 'h-11 appearance-none')}
              >
                {ARCHIVE_CATEGORIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <section>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <span className="eyebrow flex items-center gap-1.5">
                  <Camera size={11} strokeWidth={2} className="text-gold" />
                  Punto exacto en el mapa
                </span>
                <span className="text-[10px] text-muted">Obligatorio</span>
              </div>
              <PhotoLocationPicker
                lat={lat}
                lng={lng}
                locationLabel={locationLabel}
                icon={mapIcon}
                onPick={(nextLat, nextLng) => {
                  setLat(nextLat)
                  setLng(nextLng)
                  setFormError(null)
                }}
                onLocationLabelChange={setLocationLabel}
              />
            </section>

            <p className="rounded-lg border border-line/80 bg-[#0b101b] px-3 py-2.5 text-[9.5px] leading-relaxed text-muted">
              La foto se sube al bucket privado <span className="text-fog">archive</span>.
              Si todavía no ejecutaste <span className="text-fog">step9-map-photos.sql</span>,
              la ubicación se guarda en modo local en este navegador.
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
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold h-10 px-4 disabled:cursor-wait disabled:opacity-60"
            >
              <Camera size={15} strokeWidth={2} />
              {submitting ? 'Guardando…' : 'Guardar foto'}
            </button>
          </footer>
        </form>
      </div>
    </ModalShell>
  )
}
