import { useEffect, useState, type FormEvent } from 'react'
import { House, MapPin, Plus, Sparkles, UsersRound, X } from 'lucide-react'
import {
  MAP_PLACE_CATEGORIES,
  type MapIconFile,
  type MapPlaceCategory,
  type MapPlaceDraft,
} from '../../data/map'
import { cn } from '../../lib/cn'
import { LocationPicker } from './LocationPicker'
import { MapIconPicker } from './MapIconPicker'
import { ModalShell } from '../ui/ModalShell'

const inputClass =
  'h-11 w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12.5px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20'

interface PlaceFormModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (draft: MapPlaceDraft) => void
}

export function PlaceFormModal({
  open,
  onClose,
  onSubmit,
}: PlaceFormModalProps) {
  const [category, setCategory] = useState<MapPlaceCategory>('casa_nuestra')
  const [icon, setIcon] = useState<MapIconFile>('6.png')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    setCategory('casa_nuestra')
    setIcon('6.png')
    setTitle('')
    setDescription('')
    setLat(null)
    setLng(null)
    setFormError(null)
  }, [open])

  function selectCategory(value: MapPlaceCategory) {
    if (value === category) return
    const option = MAP_PLACE_CATEGORIES.find((item) => item.value === value)
    setCategory(value)
    setIcon((option?.defaultIcon ?? '6.png') as MapIconFile)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const cleanTitle = title.trim()
    const cleanDescription = description.trim()

    if (cleanTitle.length < 3) {
      setFormError('Poné un nombre de al menos 3 caracteres.')
      return
    }
    if (!cleanDescription) {
      setFormError('Sumá una descripción corta para el lugar.')
      return
    }
    if (lat === null || lng === null) {
      setFormError('Hacé clic en el mapa para fijar el punto del lugar.')
      return
    }

    onSubmit({
      title: cleanTitle,
      description: cleanDescription,
      category,
      icon,
      lat,
      lng,
    })
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="place-form-title"
      className="max-w-[640px] overflow-hidden"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[90vh]">
        <header className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-5 sm:px-6">
          <div>
            <p className="eyebrow flex items-center gap-1.5 text-gold/80">
              <MapPin size={11} strokeWidth={2} />
              Mapa de Cipolletti
            </p>
            <h2
              id="place-form-title"
              className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              Nuevo lugar fijo
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              Las casas y spots quedan en el mapa para siempre.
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
          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
            <section>
              <p className="eyebrow mb-2.5">Tipo de lugar</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {MAP_PLACE_CATEGORIES.map((option) => {
                  const active = category === option.value
                  const Icon =
                    option.value === 'casa_nuestra'
                      ? House
                      : option.value === 'casa_amigo'
                        ? UsersRound
                        : Sparkles

                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectCategory(option.value)}
                      className={cn(
                        'rounded-xl border p-3 text-left transition',
                        active
                          ? 'border-warmLine bg-warm'
                          : 'border-line bg-[#0b101b] hover:border-[#2a3648]',
                      )}
                    >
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
                          'mt-2 block text-[12px] font-semibold',
                          active ? 'text-gold' : 'text-white',
                        )}
                      >
                        {option.plural}
                      </span>
                      <span className="mt-0.5 block text-[9.5px] leading-snug text-muted">
                        {option.description}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section>
              <label htmlFor="place-title" className="eyebrow mb-2.5 block">
                Nombre del lugar
              </label>
              <input
                id="place-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={80}
                autoFocus
                placeholder="Ej. Casa de Tomi"
                className={inputClass}
              />
            </section>

            <section>
              <label htmlFor="place-description" className="eyebrow mb-2.5 block">
                Descripción
              </label>
              <textarea
                id="place-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={220}
                rows={3}
                placeholder="Contá qué hay que saber de este lugar."
                className={cn(
                  inputClass,
                  'h-auto min-h-[92px] resize-none py-3 leading-relaxed',
                )}
              />
            </section>

            <section>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <span className="eyebrow">Punto en el mapa</span>
                <span className="text-[10px] text-muted">Obligatorio</span>
              </div>
              <LocationPicker
                lat={lat}
                lng={lng}
                icon={icon}
                onPick={(nextLat, nextLng) => {
                  setLat(nextLat)
                  setLng(nextLng)
                }}
                className="h-[232px]"
              />
            </section>

            <section>
              <p className="eyebrow mb-2.5">Ícono del lugar</p>
              <MapIconPicker value={icon} onChange={setIcon} />
              <p className="mt-2 text-[10px] leading-relaxed text-muted">
                Para las casas usá el ícono 6 o 7. Para spots, elegí el que
                represente mejor el plan.
              </p>
            </section>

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
            <button type="submit" className="btn-gold h-10 px-4">
              <Plus size={15} strokeWidth={2} />
              Añadir lugar
            </button>
          </footer>
        </form>
      </div>
    </ModalShell>
  )
}
