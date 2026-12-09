import { useEffect, useState, type FormEvent } from 'react'
import {
  Award,
  Check,
  Crown,
  EyeOff,
  ImagePlus,
  Plus,
  Star,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import {
  ACHIEVEMENT_COLORS,
  ACHIEVEMENT_CRITERIA,
  type Achievement,
  type AchievementCriteria,
  type AchievementDraft,
  type AchievementIcon,
  type AchievementType,
} from '../../data/achievements'
import { cn } from '../../lib/cn'
import { prepareAchievementIcon } from '../../lib/image'
import { ModalShell } from '../ui/ModalShell'
import { AchievementEmblem } from './AchievementEmblem'
import {
  ACHIEVEMENT_ICON_CHOICES,
  AchievementGlyph,
} from './AchievementGlyph'

const TYPE_OPTIONS: Array<{
  value: AchievementType
  description: string
  icon: LucideIcon
}> = [
  {
    value: 'Normal',
    description: 'Un logro clásico de la temporada.',
    icon: Award,
  },
  {
    value: 'Oro',
    description: 'Un hito especial, con más brillo.',
    icon: Crown,
  },
  {
    value: 'Secreto',
    description: 'Una historia que se descubre jugando.',
    icon: EyeOff,
  },
]

const inputClass =
  'w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12.5px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20'

interface AchievementFormModalProps {
  open: boolean
  achievement: Achievement | null
  onClose: () => void
  onSubmit: (draft: AchievementDraft) => Promise<void> | void
}

export function AchievementFormModal({
  open,
  achievement,
  onClose,
  onSubmit,
}: AchievementFormModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [xp, setXp] = useState('50')
  const [points, setPoints] = useState('25')
  const [type, setType] = useState<AchievementType>('Normal')
  const [color, setColor] = useState<string>(ACHIEVEMENT_COLORS[0].value)
  const [icon, setIcon] = useState<AchievementIcon>('trophy')
  const [criteria, setCriteria] = useState<AchievementCriteria>('manual')
  const [isSecret, setIsSecret] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined)
  const [imageFile, setImageFile] = useState<File | undefined>(undefined)
  const [iconError, setIconError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return

    if (achievement) {
      setTitle(achievement.title)
      setDescription(achievement.description)
      setXp(String(achievement.xp))
      setPoints(String(achievement.points))
      setType(achievement.type)
      setColor(achievement.color)
      setIcon(achievement.icon)
      setCriteria(achievement.criteria)
      setIsSecret(achievement.isSecret)
      setImageUrl(achievement.imageUrl)
      setImageFile(undefined)
    } else {
      setTitle('')
      setDescription('')
      setXp('50')
      setPoints('25')
      setType('Normal')
      setColor(ACHIEVEMENT_COLORS[0].value)
      setIcon('trophy')
      setCriteria('manual')
      setIsSecret(false)
      setImageUrl(undefined)
      setImageFile(undefined)
    }

    setIconError(null)
    setFormError(null)
    setSubmitting(false)
  }, [open, achievement])

  const isEditing = Boolean(achievement)
  const selectedColor =
    ACHIEVEMENT_COLORS.find((option) => option.value === color) ?? ACHIEVEMENT_COLORS[0]

  const numericXp = Number(xp)
  const numericPoints = Number(points)
  const preview: Achievement = {
    id: 'preview',
    title: title.trim() || 'Nombre del logro',
    description: description.trim() || 'Requisito para conseguirlo.',
    xp: Number.isFinite(numericXp) && numericXp >= 0 ? Math.round(numericXp) : 0,
    points:
      Number.isFinite(numericPoints) && numericPoints >= 0
        ? Math.round(numericPoints)
        : 0,
    type,
    color,
    icon,
    criteria,
    isSecret,
    imageUrl,
    earnedBy: [],
    createdAt: '',
  }

  async function onIconSelected(file: File | undefined) {
    if (!file) return
    setIconError(null)

    try {
      setImageUrl(await prepareAchievementIcon(file))
      setImageFile(file)
    } catch (error) {
      setIconError(
        error instanceof Error ? error.message : 'No pudimos cargar la imagen.',
      )
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setFormError(null)

    const cleanTitle = title.trim()
    const cleanDescription = description.trim()

    if (cleanTitle.length < 3) {
      setFormError('Poné un nombre de al menos 3 caracteres.')
      return
    }
    if (!cleanDescription) {
      setFormError('Sumá una descripción o requisito para el logro.')
      return
    }
    if (!Number.isFinite(numericXp) || numericXp < 0) {
      setFormError('La XP debe ser un número igual o mayor a 0.')
      return
    }
    if (!Number.isFinite(numericPoints) || numericPoints < 0) {
      setFormError('Los puntos deben ser un número igual o mayor a 0.')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        title: cleanTitle,
        description: cleanDescription,
        xp: Math.round(numericXp),
        points: Math.round(numericPoints),
        type,
        color,
        icon,
        criteria,
        isSecret,
        imageUrl,
        imageFile,
      })
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'No pudimos guardar el logro.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="achievement-form-title"
      className="max-w-[680px] overflow-hidden"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[90vh]">
        <header className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="eyebrow text-gold/80">Panel de administrador</p>
            <h2
              id="achievement-form-title"
              className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              {isEditing ? 'Editar logro' : 'Nuevo logro'}
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              Diseñá una insignia que cuente una historia.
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
            <div className="flex items-center gap-4 rounded-xl border border-line bg-[#0b101b] p-3.5">
              <AchievementEmblem achievement={preview} earned size="md" />
              <div className="min-w-0">
                <p className="eyebrow">Vista previa</p>
                <p className="mt-1 truncate text-[14px] font-semibold text-white">
                  {preview.title}
                </p>
                <p className="mt-1 text-[10px] text-muted">
                  {type} · +{preview.xp} XP · +{preview.points} puntos
                </p>
              </div>
            </div>

            <section className="grid gap-4">
              <div>
                <label htmlFor="achievement-title" className="eyebrow mb-2 block">
                  Nombre del logro
                </label>
                <input
                  id="achievement-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={60}
                  autoFocus
                  placeholder="Ej. Leyenda del verano"
                  className={cn(inputClass, 'h-11')}
                />
              </div>

              <div>
                <label
                  htmlFor="achievement-description"
                  className="eyebrow mb-2 block"
                >
                  Descripción / requisito
                </label>
                <textarea
                  id="achievement-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={160}
                  rows={2}
                  placeholder="Contá qué hay que hacer para conseguirlo."
                  className={cn(inputClass, 'min-h-[76px] resize-none py-3 leading-relaxed')}
                />
              </div>
            </section>

            <section>
              <label
                htmlFor="achievement-criteria"
                className="eyebrow mb-2 block"
              >
                Se desbloquea cuando…
              </label>
              <select
                id="achievement-criteria"
                value={criteria}
                onChange={(event) =>
                  setCriteria(event.target.value as AchievementCriteria)
                }
                className={cn(inputClass, 'h-11 cursor-pointer')}
              >
                {ACHIEVEMENT_CRITERIA.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-[10px] leading-relaxed text-muted">
                Los logros automáticos se acreditan al cumplir la condición, con sus
                puntos y XP. Los manuales quedan a cargo de Gero.
              </p>
            </section>

            <section>
              <p className="eyebrow mb-2">Recompensas</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="achievement-xp"
                    className="mb-1.5 block text-[10.5px] text-muted"
                  >
                    XP
                  </label>
                  <div className="relative">
                    <Zap
                      size={14}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gold"
                    />
                    <input
                      id="achievement-xp"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={xp}
                      onChange={(event) => setXp(event.target.value)}
                      className={cn(inputClass, 'h-11 pl-9')}
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="achievement-points"
                    className="mb-1.5 block text-[10.5px] text-muted"
                  >
                    Puntos extra
                  </label>
                  <div className="relative">
                    <Star
                      size={14}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gold"
                    />
                    <input
                      id="achievement-points"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={points}
                      onChange={(event) => setPoints(event.target.value)}
                      className={cn(inputClass, 'h-11 pl-9')}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section>
              <p className="eyebrow mb-2">Tipo de logro</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {TYPE_OPTIONS.map((option) => {
                  const Icon = option.icon
                  const active = type === option.value

                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setType(option.value)}
                      className={cn(
                        'rounded-xl border p-3 text-left transition',
                        active
                          ? 'border-warmLine bg-warm'
                          : 'border-line bg-[#0b101b] hover:border-[#2a3648]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-lg border',
                          active
                            ? 'border-warmLine bg-[#332d1c] text-gold'
                            : 'border-line bg-[#131a28] text-muted',
                        )}
                      >
                        <Icon size={14} strokeWidth={1.7} />
                      </span>
                      <span
                        className={cn(
                          'mt-2 block text-[11.5px] font-semibold',
                          active ? 'text-gold' : 'text-white',
                        )}
                      >
                        {option.value}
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
              <label
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition',
                  isSecret
                    ? 'border-[#4b3f6b] bg-[#1b1730]'
                    : 'border-line bg-[#0b101b] hover:border-[#2a3648]',
                )}
              >
                <input
                  type="checkbox"
                  checked={isSecret}
                  onChange={(event) => setIsSecret(event.target.checked)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                    isSecret
                      ? 'border-[#c5b8f0] bg-[#c5b8f0] text-[#1b1730]'
                      : 'border-line bg-[#111622] text-transparent',
                  )}
                >
                  <Check size={13} strokeWidth={3} />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
                    <EyeOff size={13} strokeWidth={1.9} className="text-[#c5b8f0]" />
                    🔒 Logro oculto (secreto hasta desbloquearse)
                  </span>
                  <span className="mt-1 block text-[10px] leading-relaxed text-muted">
                    Tomi, Nico y Mateo verán “?” y “...” hasta conseguirlo. Gero
                    siempre ve la información real y una etiqueta “Oculto”.
                  </span>
                </span>
              </label>
            </section>

            <section>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <p className="eyebrow">Color y brillo</p>
                <span className="text-[10px] text-muted">{selectedColor.name}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {ACHIEVEMENT_COLORS.map((option) => {
                  const active = color === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-label={`Color ${option.name}`}
                      aria-pressed={active}
                      onClick={() => setColor(option.value)}
                      className={cn(
                        'h-8 w-8 rounded-full border-2 transition',
                        active
                          ? 'scale-110 border-white/90 ring-2 ring-white/10'
                          : 'border-transparent hover:scale-105 hover:border-white/30',
                      )}
                      style={{ background: option.value }}
                    />
                  )
                })}
              </div>
            </section>

            <section>
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <p className="eyebrow">Icono del logro</p>
                <span className="text-[10px] text-muted">
                  Elegí uno o subí una imagen
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {ACHIEVEMENT_ICON_CHOICES.map((option) => {
                  const active = !imageUrl && icon === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-label={`Icono ${option.label}`}
                      aria-pressed={active}
                      onClick={() => {
                        setIcon(option.value)
                        setImageUrl(undefined)
                        setImageFile(undefined)
                        setIconError(null)
                      }}
                      className={cn(
                        'flex h-10 items-center justify-center rounded-lg border transition',
                        active
                          ? 'border-warmLine bg-warm text-gold'
                          : 'border-line bg-[#0b101b] text-muted hover:border-[#2a3648] hover:text-white',
                      )}
                    >
                      <AchievementGlyph
                        icon={option.value}
                        size={17}
                        strokeWidth={1.7}
                      />
                    </button>
                  )
                })}
              </div>

              <label className="mt-2.5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-line bg-[#0a0f19] px-3.5 py-3 transition hover:border-gold/40">
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    void onIconSelected(file)
                  }}
                />
                <span className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-[#111622] text-gold">
                    <ImagePlus size={15} strokeWidth={1.7} />
                  </span>
                  <span>
                    <span className="block text-[11.5px] font-medium text-white">
                      {imageUrl ? 'Cambiar imagen' : 'Subir imagen'}
                    </span>
                    <span className="block text-[9.5px] text-muted">
                      Recomendado: 512x512px
                    </span>
                  </span>
                </span>
                {imageUrl && (
                  <span className="rounded-full border border-[#244134] bg-[#14241d] px-2 py-1 text-[9px] font-medium text-mint">
                    Imagen cargada
                  </span>
                )}
              </label>

              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-[9.5px] text-muted">
                  La imagen se sube al Storage privado de Supabase.
                </p>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl(undefined)
                      setImageFile(undefined)
                      setIconError(null)
                    }}
                    className="shrink-0 text-[10px] text-muted transition hover:text-[#e2a297]"
                  >
                    Quitar imagen
                  </button>
                )}
              </div>

              {iconError && (
                <p role="alert" className="mt-2 text-[10.5px] text-[#e2a297]">
                  {iconError}
                </p>
              )}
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
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold h-10 px-4 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isEditing ? (
                <Check size={15} strokeWidth={2} />
              ) : (
                <Plus size={15} strokeWidth={2} />
              )}
              {submitting
                ? 'Guardando…'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear logro'}
            </button>
          </footer>
        </form>
      </div>
    </ModalShell>
  )
}
