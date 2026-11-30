import { useEffect, useState, type FormEvent } from 'react'
import { Camera, Film, MapPin, Upload, UploadCloud, X } from 'lucide-react'
import {
  ARCHIVE_CATEGORIES,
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
import { isAllowedMediaType } from '../../lib/supabaseMedia'
import { PhotoLocationPicker } from '../map/PhotoLocationPicker'
import { ModalShell } from '../ui/ModalShell'
import { ARCHIVE_CATEGORY_VISUALS } from './archiveMeta'

interface SelectedFile {
  file: File
  name: string
  size: number
  mimeType: string
}

interface ArchiveUploadModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (draft: ArchiveDraft) => Promise<void>
}

const inputClass =
  'w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12.5px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20'

export function ArchiveUploadModal({ open, onClose, onSubmit }: ArchiveUploadModalProps) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ArchiveMediaType>('Foto')
  const [category, setCategory] = useState<ArchiveCategory>('Aventuras')
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [locationEnabled, setLocationEnabled] = useState(false)
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)
  const [locationLabel, setLocationLabel] = useState('')

  const photoMapIcon = defaultMapIconForCategory(category)
  const photoMapOption = mapIconOption(photoMapIcon)

  useEffect(() => {
    if (!open) return
    setTitle('')
    setType('Foto')
    setCategory('Aventuras')
    setSelectedFile(null)
    setDragActive(false)
    setSubmitting(false)
    setFormError(null)
    setLocationEnabled(false)
    setLat(null)
    setLng(null)
    setLocationLabel('')
  }, [open])

  function handleFile(file: File | undefined) {
    if (!file) return

    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')

    if (!isImage && !isVideo) {
      setFormError('Elegí una foto o un video para sumar al Archivo.')
      return
    }

    if (!isAllowedMediaType(file.type)) {
      setFormError(
        'Formato no soportado. Usá JPG, PNG, WebP, GIF, MP4, WebM o MOV.',
      )
      return
    }

    setSelectedFile({
      file,
      name: file.name,
      size: file.size,
      mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
    })
    setType(isVideo ? 'Video' : 'Foto')
    if (isVideo) setLocationEnabled(false)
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
      setFormError('Elegí una foto o un video para subir.')
      return
    }

    const cleanTitle = title.trim()
    if (cleanTitle.length < 3) {
      setFormError('Poné un nombre de al menos 3 caracteres.')
      return
    }

    const withLocation = type === 'Foto' && locationEnabled
    if (withLocation && (lat === null || lng === null)) {
      setFormError(
        'Marcá el punto en el mapa o usá “Mi ubicación actual” para ubicar la foto.',
      )
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        title: cleanTitle,
        type,
        category,
        fileName: selectedFile.name,
        mimeType: selectedFile.mimeType,
        fileSize: selectedFile.size,
        file: selectedFile.file,
        ...(withLocation && lat !== null && lng !== null
          ? {
              lat,
              lng,
              locationLabel: locationLabel.trim() || 'Cipolletti',
            }
          : {}),
      })
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'No pudimos subir el archivo.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="archive-upload-title"
      className="max-w-[660px] overflow-hidden"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[90vh]">
        <header className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="eyebrow text-gold/80">Archivo del verano</p>
            <h2
              id="archive-upload-title"
              className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              Subir archivo
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              Sumá una foto o un video a la colección del grupo.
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
                'flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-5 py-7 text-center transition',
                dragActive
                  ? 'border-gold/60 bg-gold/[0.05]'
                  : 'border-line bg-[#0a0f19] hover:border-gold/40 hover:bg-white/[0.015]',
              )}
            >
              <input
                type="file"
                accept="image/*,video/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  handleFile(file)
                }}
              />

              {selectedFile ? (
                <>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#244134] bg-[#14241d] text-mint">
                    {type === 'Video' ? (
                      <Film size={19} strokeWidth={1.7} />
                    ) : (
                      <Camera size={19} strokeWidth={1.7} />
                    )}
                  </span>
                  <span className="mt-3 block max-w-full truncate text-[12.5px] font-medium text-white">
                    {selectedFile.name}
                  </span>
                  <span className="mt-1 block text-[10px] text-muted">
                    {formatFileSize(selectedFile.size)} · {selectedFile.mimeType || type}
                  </span>
                  <span className="mt-2 text-[10px] text-gold/90">Cambiar archivo</span>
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
                    Arrastrá tu archivo o elegilo acá
                  </span>
                  <span className="mt-1 text-[10px] text-muted">
                    Fotos y videos · Se guardan en Supabase
                  </span>
                </>
              )}
            </label>

            <fieldset>
              <legend className="eyebrow mb-2">Tipo de archivo</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {(['Video', 'Foto'] as const).map((option) => {
                  const active = type === option
                  const Icon = option === 'Video' ? Film : Camera
                  return (
                    <label
                      key={option}
                      className={cn(
                        'flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 transition',
                        active
                          ? 'border-warmLine bg-warm'
                          : 'border-line bg-[#0b101b] hover:border-[#2a3648]',
                      )}
                    >
                      <input
                        type="radio"
                        name="archive-media-type"
                        value={option}
                        checked={active}
                        onChange={() => {
                          setType(option)
                          if (option === 'Video') setLocationEnabled(false)
                        }}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-lg border',
                          active
                            ? 'border-warmLine bg-[#332d1c] text-gold'
                            : 'border-line bg-[#131a28] text-muted',
                        )}
                      >
                        <Icon size={15} strokeWidth={1.7} />
                      </span>
                      <span
                        className={cn(
                          'text-[12px] font-semibold',
                          active ? 'text-gold' : 'text-white',
                        )}
                      >
                        {option}
                      </span>
                      <span
                        className={cn(
                          'ml-auto flex h-4 w-4 items-center justify-center rounded-full border',
                          active ? 'border-gold' : 'border-line',
                        )}
                      >
                        {active && <span className="h-2 w-2 rounded-full bg-gold" />}
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="archive-title" className="eyebrow mb-2 block">
                Nombre del archivo
              </label>
              <input
                id="archive-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={64}
                autoFocus
                placeholder="Ej. Atardecer en la playa"
                className={cn(inputClass, 'h-11')}
              />
              <p className="mt-1.5 text-[9.5px] text-muted">
                Este es el nombre que se va a ver en la galería.
              </p>
            </div>

            <fieldset>
              <legend className="eyebrow mb-2">Etiqueta / categoría</legend>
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
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[11.5px] font-medium transition',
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
            </fieldset>

            {type === 'Foto' && (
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
                      Marcar ubicación en el mapa de Cipolletti
                    </span>
                    <span className="mt-0.5 block text-[10px] leading-relaxed text-muted">
                      Opcional. Si la activás, la foto también aparece como
                      recuerdo en el mapa.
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
              El archivo se sube al bucket privado <span className="text-fog">archive</span> de
              Supabase. La galería usa URLs firmadas para mostrarlo y descargarlo.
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
              <Upload size={15} strokeWidth={2} />
              {submitting ? 'Subiendo…' : 'Subir archivo'}
            </button>
          </footer>
        </form>
      </div>
    </ModalShell>
  )
}
