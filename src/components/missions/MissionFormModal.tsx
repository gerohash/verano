import { useEffect, useState, type FormEvent } from 'react'
import {
  Check,
  Flag,
  ImagePlus,
  Layers,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  UserRound,
  UsersRound,
  Vote,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import {
  MISSION_CATEGORIES,
  getMissionAudienceIds,
  type MissionCategory,
  type MissionDraft,
  type MissionType,
  type MissionView,
} from '../../data/missions'
import { DUOS } from '../../data/rankings'
import {
  defaultMapIconForCategory,
  normalizeMapIcon,
  type MapIconFile,
} from '../../data/map'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/cn'
import { prepareCover } from '../../lib/image'
import { MapIconPicker } from '../map/MapIconPicker'
import { LocationPicker } from '../map/LocationPicker'
import { Avatar } from '../ui/Avatar'
import { ModalShell } from '../ui/ModalShell'

const TYPE_OPTIONS: Array<{
  value: MissionType
  description: string
  icon: LucideIcon
}> = [
  { value: 'Principal', description: 'El gran objetivo del verano.', icon: Flag },
  { value: 'Secundaria', description: 'Retos que suman al camino.', icon: Layers },
  { value: 'Espontánea', description: 'Un plan que surge y se recuerda.', icon: Sparkles },
]

const inputClass =
  'h-11 w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12.5px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20'

type MissionFormMode = 'direct' | 'proposal'
type MissionModality = 'individual' | 'duo' | 'group'

const MODALITY_OPTIONS: Array<{
  value: MissionModality
  title: string
  description: string
  icon: LucideIcon
}> = [
  {
    value: 'individual',
    title: 'Individual',
    description: 'Cada asignado la completa por su cuenta.',
    icon: UserRound,
  },
  {
    value: 'duo',
    title: 'De Dupla (2v2)',
    description: 'Al completarla, suma puntos a cada integrante asignado.',
    icon: Swords,
  },
  {
    value: 'group',
    title: 'Grupal (los 4)',
    description: 'Cuenta para todo el grupo y aparece en Grupales.',
    icon: UsersRound,
  },
]

interface MissionFormModalProps {
  open: boolean
  mission: MissionView | null
  onClose: () => void
  onSubmit: (draft: MissionDraft) => void
  /** Cuando existe, el formulario puede enviar la misión a votación. */
  onPropose?: (draft: MissionDraft) => void
  /** Gero puede crear directamente. Los demás sólo pueden proponer. */
  canCreateDirect?: boolean
  /** Habilita el envío a “Misiones por votar”. */
  canPropose?: boolean
}

export function MissionFormModal({
  open,
  mission,
  onClose,
  onSubmit,
  onPropose,
  canCreateDirect = true,
  canPropose = false,
}: MissionFormModalProps) {
  const { users } = useAuth()
  const [mode, setMode] = useState<MissionFormMode>('direct')
  const [type, setType] = useState<MissionType>('Principal')
  const [category, setCategory] = useState<MissionCategory>('Cultura')
  const [isGroup, setIsGroup] = useState(false)
  const [isDuo, setIsDuo] = useState(false)
  const [assignedUserIds, setAssignedUserIds] = useState<string[]>([])
  const [requiresValidation, setRequiresValidation] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [points, setPoints] = useState('25')
  const [xp, setXp] = useState('50')
  const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined)
  const [coverFile, setCoverFile] = useState<File | undefined>(undefined)
  const [coverError, setCoverError] = useState<string | null>(null)
  const [locationLat, setLocationLat] = useState<number | null>(null)
  const [locationLng, setLocationLng] = useState<number | null>(null)
  const [locationName, setLocationName] = useState('')
  const [mapIcon, setMapIcon] = useState<MapIconFile>(
    defaultMapIconForCategory('Cultura'),
  )
  const [formError, setFormError] = useState<string | null>(null)
  const assignableUsers = users.filter((member) => Boolean(member.profileId))
  const allAssignableIds = assignableUsers.map((member) => member.id)
  const rosterKey = assignableUsers
    .map((member) => `${member.id}:${member.profileId}`)
    .join('|')

  useEffect(() => {
    if (!open) return

    setMode(
      mission || !canPropose || canCreateDirect
        ? 'direct'
        : 'proposal',
    )

    if (mission) {
      setType(mission.type)
      setCategory(mission.category)
      setIsGroup(mission.isGroup)
      setIsDuo(Boolean(mission.isDuo))
      setAssignedUserIds(
        mission.isGroup
          ? allAssignableIds
          : getMissionAudienceIds(mission, assignableUsers),
      )
      setRequiresValidation(mission.requiresValidation)
      setTitle(mission.title)
      setDescription(mission.description)
      setPoints(String(mission.points))
      setXp(String(mission.xp))
      setCoverUrl(mission.coverUrl)
      setCoverFile(undefined)
      setLocationLat(mission.locationLat)
      setLocationLng(mission.locationLng)
      setLocationName(mission.locationName)
      setMapIcon(
        normalizeMapIcon(
          mission.mapIcon,
          defaultMapIconForCategory(mission.category),
        ),
      )
    } else {
      setType('Principal')
      setCategory('Cultura')
      setIsGroup(false)
      setIsDuo(false)
      setAssignedUserIds(allAssignableIds)
      setRequiresValidation(false)
      setTitle('')
      setDescription('')
      setPoints('25')
      setXp('50')
      setCoverUrl(undefined)
      setCoverFile(undefined)
      setLocationLat(null)
      setLocationLng(null)
      setLocationName('')
      setMapIcon(defaultMapIconForCategory('Cultura'))
    }

    setCoverError(null)
    setFormError(null)
  }, [canCreateDirect, canPropose, open, mission, rosterKey])

  const isEditing = Boolean(mission)
  const proposalMode = !isEditing && canPropose && mode === 'proposal'
  const showModeChoice = !isEditing && canPropose && canCreateDirect
  const modality: MissionModality = isGroup
    ? 'group'
    : isDuo
      ? 'duo'
      : 'individual'

  async function onCoverSelected(file: File | undefined) {
    if (!file) return
    setCoverError(null)

    try {
      setCoverUrl(await prepareCover(file))
      setCoverFile(file)
    } catch (error) {
      setCoverError(error instanceof Error ? error.message : 'No pudimos cargar la imagen.')
    }
  }

  function changeModality(next: MissionModality) {
    if (next === 'group') {
      setIsGroup(true)
      setIsDuo(false)
      setAssignedUserIds(allAssignableIds)
      return
    }

    setIsGroup(false)
    setIsDuo(next === 'duo')

    if (next === 'duo') {
      setAssignedUserIds((current) =>
        current.length >= 2 ? current : allAssignableIds.slice(0, 2),
      )
    }
  }

  function toggleAssignedUser(id: string) {
    if (isGroup) return

    setAssignedUserIds((current) => {
      if (current.includes(id)) {
        if (current.length <= 1) return current
        return current.filter((memberId) => memberId !== id)
      }

      return allAssignableIds.filter(
        (memberId) => memberId === id || current.includes(memberId),
      )
    })
  }

  function selectDuoMembers(memberIds: string[]) {
    setIsGroup(false)
    setIsDuo(true)
    setAssignedUserIds(
      allAssignableIds.filter((memberId) => memberIds.includes(memberId)),
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const cleanTitle = title.trim()
    const cleanDescription = description.trim()
    const cleanLocationName = locationName.trim()
    const numericPoints = Number(points)
    const numericXp = Number(xp)

    if (cleanTitle.length < 3) {
      setFormError('Poné un nombre de al menos 3 caracteres.')
      return
    }
    if (!cleanDescription) {
      setFormError('Sumá una descripción corta para la misión.')
      return
    }
    if (!Number.isFinite(numericPoints) || numericPoints < 0) {
      setFormError('Los puntos deben ser un número igual o mayor a 0.')
      return
    }
    if (!Number.isFinite(numericXp) || numericXp < 0) {
      setFormError('La XP debe ser un número igual o mayor a 0.')
      return
    }
    if (
      (locationLat !== null || locationLng !== null) &&
      !cleanLocationName
    ) {
      setFormError('Ponele un nombre al punto del mapa.')
      return
    }

    const selectedUserIds = isGroup
      ? allAssignableIds
      : allAssignableIds.filter((id) => assignedUserIds.includes(id))

    if (selectedUserIds.length === 0) {
      setFormError('Elegí al menos un participante para la misión.')
      return
    }
    if (isDuo && selectedUserIds.length < 2) {
      setFormError('Una misión de dupla necesita al menos 2 participantes.')
      return
    }

    const isEveryone =
      allAssignableIds.length > 0 &&
      selectedUserIds.length >= allAssignableIds.length
    const normalizedAssignedUserIds = isEveryone
      ? null
      : selectedUserIds
    const assignedTo =
      selectedUserIds.length === 1
        ? assignableUsers.find((member) => member.id === selectedUserIds[0])
            ?.profileId ?? null
        : null

    const draft: MissionDraft = {
      title: cleanTitle,
      description: cleanDescription,
      category,
      type,
      isGroup,
      isDuo,
      points: Math.round(numericPoints),
      xp: Math.round(numericXp),
      assignedTo,
      assignedUserIds: normalizedAssignedUserIds,
      requiresValidation,
      locationLat,
      locationLng,
      locationName: cleanLocationName,
      mapIcon,
      coverUrl,
      coverFile,
    }

    if (proposalMode) {
      onPropose?.(draft)
      return
    }

    onSubmit(draft)
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="mission-form-title"
      className="max-w-[640px] overflow-hidden"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[90vh]">
        <header className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-5 sm:px-6">
          <div>
            <p className="eyebrow text-gold/80">
              {proposalMode ? 'Propuesta de misión' : 'Panel de administrador'}
            </p>
            <h2
              id="mission-form-title"
              className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              {isEditing
                ? 'Editar misión'
                : proposalMode
                  ? 'Proponer misión'
                  : 'Nueva misión'}
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              {proposalMode
                ? 'Tu propuesta se envía a “Misiones por votar”. El grupo la aprueba o rechaza.'
                : isEditing
                  ? 'Solo Gero puede editar misiones.'
                  : 'Creá la misión directamente o enviala a votación.'}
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
            {showModeChoice && (
              <section className="rounded-xl border border-line bg-[#0b101b] p-3.5">
                <p className="eyebrow mb-2.5">¿Cómo querés crearla?</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={mode === 'direct'}
                    onClick={() => setMode('direct')}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                      mode === 'direct'
                        ? 'border-warmLine bg-warm'
                        : 'border-line bg-[#111622] hover:border-[#2a3648]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                        mode === 'direct'
                          ? 'border-warmLine bg-[#332d1c] text-gold'
                          : 'border-line bg-[#131a28] text-muted',
                      )}
                    >
                      <ShieldCheck size={15} strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block text-[12px] font-semibold',
                          mode === 'direct' ? 'text-gold' : 'text-white',
                        )}
                      >
                        Crear directamente
                      </span>
                      <span className="mt-0.5 block text-[9.5px] text-muted">
                        Se añade ya a la lista de Misiones.
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={mode === 'proposal'}
                    onClick={() => setMode('proposal')}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                      mode === 'proposal'
                        ? 'border-warmLine bg-warm'
                        : 'border-line bg-[#111622] hover:border-[#2a3648]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                        mode === 'proposal'
                          ? 'border-warmLine bg-[#332d1c] text-gold'
                          : 'border-line bg-[#131a28] text-muted',
                      )}
                    >
                      <Vote size={15} strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block text-[12px] font-semibold',
                          mode === 'proposal' ? 'text-gold' : 'text-white',
                        )}
                      >
                        Enviar a votación
                      </span>
                      <span className="mt-0.5 block text-[9.5px] text-muted">
                        Los 4 integrantes deciden si se crea.
                      </span>
                    </span>
                  </button>
                </div>
              </section>
            )}

            {!isEditing && canPropose && !canCreateDirect && (
              <p className="rounded-lg border border-gold/20 bg-gold/[0.05] px-3 py-2 text-[10.5px] leading-relaxed text-gold-soft/90">
                Esta misión se enviará a “Misiones por votar”. Gero, Tomi, Nico y
                Mateo la deciden entre todos.
              </p>
            )}

            <section>
              <p className="eyebrow mb-2.5">Tipo de misión</p>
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
              <p className="eyebrow mb-2.5">Categoría</p>
              <div className="flex flex-wrap gap-2">
                {MISSION_CATEGORIES.map((option) => {
                  const active = category === option
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (option !== category) {
                          setMapIcon(defaultMapIconForCategory(option))
                        }
                        setCategory(option)
                      }}
                      className={cn(
                        'rounded-full border px-4 py-2 text-[12px] font-medium transition',
                        active
                          ? 'border-warmLine bg-warm text-gold'
                          : 'border-line bg-[#111622] text-fog hover:border-[#2a3648] hover:text-white',
                      )}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
            </section>

            <section>
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <p className="eyebrow">Modalidad</p>
                <span className="text-[10px] text-muted">
                  {modality === 'duo'
                    ? '2v2'
                    : modality === 'group'
                      ? 'Los 4'
                      : 'Individual'}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {MODALITY_OPTIONS.map((option) => {
                  const Icon = option.icon
                  const active = modality === option.value

                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => changeModality(option.value)}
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
                        {option.title}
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
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <p className="eyebrow">Participantes asignados</p>
                <span className="text-[10px] text-muted">
                  {isGroup
                    ? 'Los 4 integrantes'
                    : `${assignedUserIds.length} de ${allAssignableIds.length}`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {assignableUsers.map((member) => {
                  const active = assignedUserIds.includes(member.id)

                  return (
                    <button
                      key={member.id}
                      type="button"
                      aria-pressed={active}
                      disabled={isGroup}
                      onClick={() => toggleAssignedUser(member.id)}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border p-2.5 text-left transition',
                        active
                          ? 'border-warmLine bg-warm'
                          : 'border-line bg-[#0b101b] hover:border-[#2a3648]',
                        isGroup && 'cursor-not-allowed opacity-80',
                      )}
                    >
                      <Avatar user={member} size="xs" />
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate text-[11.5px] font-semibold',
                          active ? 'text-gold' : 'text-white',
                        )}
                      >
                        {member.name}
                      </span>
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          active
                            ? 'border-gold bg-gold text-[#171208]'
                            : 'border-line bg-[#131a28] text-transparent',
                        )}
                      >
                        <Check size={10} strokeWidth={3} />
                      </span>
                    </button>
                  )
                })}
              </div>

              {isDuo && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {DUOS.map((duo) => {
                    const memberIds = duo.memberIds.filter((id) =>
                      allAssignableIds.includes(id),
                    )
                    const active =
                      memberIds.length > 0 &&
                      memberIds.every((id) => assignedUserIds.includes(id)) &&
                      assignedUserIds.length === memberIds.length

                    return (
                      <button
                        key={duo.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectDuoMembers(memberIds)}
                        className={cn(
                          'rounded-full border px-3.5 py-2 text-[11px] font-medium transition',
                          active
                            ? 'border-warmLine bg-warm text-gold'
                            : 'border-line bg-[#111622] text-fog hover:border-[#2a3648] hover:text-white',
                        )}
                      >
                        {duo.label} ({duo.formula})
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    aria-pressed={
                      allAssignableIds.length > 0 &&
                      assignedUserIds.length === allAssignableIds.length
                    }
                    onClick={() => selectDuoMembers(allAssignableIds)}
                    className={cn(
                      'rounded-full border px-3.5 py-2 text-[11px] font-medium transition',
                      allAssignableIds.length > 0 &&
                        assignedUserIds.length === allAssignableIds.length
                        ? 'border-warmLine bg-warm text-gold'
                        : 'border-line bg-[#111622] text-fog hover:border-[#2a3648] hover:text-white',
                    )}
                  >
                    Ambas duplas (los 4)
                  </button>
                </div>
              )}

              <p className="mt-2 text-[10px] leading-relaxed text-muted">
                {isGroup
                  ? 'Las misiones grupales aplican a los 4 integrantes.'
                  : 'Solo los participantes elegidos verán la misión como pendiente y sumarán su progreso. Si están los 4, queda como misión para todo el grupo.'}
                {' '}Cambiar la asignación de una misión existente reinicia su progreso.
              </p>
            </section>

            <section className="flex items-center justify-between gap-4 rounded-xl border border-line bg-[#0b101b] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <ShieldCheck size={17} strokeWidth={1.7} className="shrink-0 text-gold" />
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-white">
                    Requiere validación de otro integrante
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    Al finalizarla queda pendiente y la XP se acredita cuando otro miembro la aprueba.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={requiresValidation}
                aria-label="Requiere validación de otro integrante"
                onClick={() => setRequiresValidation((value) => !value)}
                className={cn(
                  'relative h-6 w-11 shrink-0 rounded-full border transition',
                  requiresValidation ? 'border-gold/50 bg-gold' : 'border-line bg-[#1b2331]',
                )}
              >
                <span
                  className={cn(
                    'absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full transition-all',
                    requiresValidation ? 'left-[22px] bg-[#171208]' : 'left-1 bg-fog',
                  )}
                />
              </button>
            </section>

            <section>
              <label htmlFor="mission-title" className="eyebrow mb-2.5 block">
                Nombre de la misión
              </label>
              <input
                id="mission-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={80}
                autoFocus
                placeholder="Ej. Pasarse 3 videojuegos"
                className={inputClass}
              />
            </section>

            <section>
              <label htmlFor="mission-description" className="eyebrow mb-2.5 block">
                Descripción
              </label>
              <textarea
                id="mission-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={200}
                rows={3}
                placeholder="Contá en una línea de qué se trata."
                className={cn(inputClass, 'h-auto min-h-[92px] resize-none py-3 leading-relaxed')}
              />
            </section>

            <section>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow flex items-center gap-1.5">
                  <MapPin size={11} strokeWidth={2} className="text-gold" />
                  Ubicación en el mapa
                </p>
                <span className="text-[10px] text-muted">
                  {locationLat !== null && locationLng !== null
                    ? 'Vinculada'
                    : 'Opcional'}
                </span>
              </div>

              <LocationPicker
                lat={locationLat}
                lng={locationLng}
                icon={mapIcon}
                onPick={(nextLat, nextLng) => {
                  setLocationLat(nextLat)
                  setLocationLng(nextLng)
                }}
                className="h-[220px]"
              />

              <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div>
                  <label
                    htmlFor="mission-location-name"
                    className="mb-1.5 block text-[10.5px] text-muted"
                  >
                    Nombre del punto
                  </label>
                  <input
                    id="mission-location-name"
                    value={locationName}
                    onChange={(event) => setLocationName(event.target.value)}
                    maxLength={80}
                    placeholder="Ej. Costanera de Cipolletti"
                    className={inputClass}
                  />
                </div>
                {locationLat !== null && locationLng !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocationLat(null)
                      setLocationLng(null)
                      setLocationName('')
                    }}
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-line px-3 text-[10.5px] font-medium text-muted transition hover:border-[#4a2a24] hover:text-[#e2a297]"
                  >
                    Quitar ubicación
                  </button>
                )}
              </div>

              <div className="mt-4">
                <p className="eyebrow mb-2.5">Ícono en el mapa</p>
                <MapIconPicker value={mapIcon} onChange={setMapIcon} />
                <p className="mt-2 text-[10px] leading-relaxed text-muted">
                  El ícono define el color y el filtro de la misión en el mapa.
                  Las casas (6 y 7) también se pueden usar como punto especial.
                </p>
              </div>
            </section>

            <section>
              <p className="eyebrow mb-2.5">Recompensas</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="mission-points" className="mb-1.5 block text-[10.5px] text-muted">
                    Puntos
                  </label>
                  <div className="relative">
                    <Star
                      size={14}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gold"
                    />
                    <input
                      id="mission-points"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={points}
                      onChange={(event) => setPoints(event.target.value)}
                      className={cn(inputClass, 'pl-9')}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="mission-xp" className="mb-1.5 block text-[10.5px] text-muted">
                    XP
                  </label>
                  <div className="relative">
                    <Zap
                      size={14}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gold"
                    />
                    <input
                      id="mission-xp"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={xp}
                      onChange={(event) => setXp(event.target.value)}
                      className={cn(inputClass, 'pl-9')}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <span className="eyebrow">Portada</span>
                <span className="text-[10px] text-muted">Recomendado: 800x450px</span>
              </div>

              <label className="group relative block h-[132px] cursor-pointer overflow-hidden rounded-xl border border-dashed border-line bg-[#0a0f19] transition hover:border-gold/40">
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    void onCoverSelected(file)
                  }}
                />

                {coverUrl ? (
                  <>
                    <img
                      src={coverUrl}
                      alt="Portada elegida"
                      className="h-full w-full object-cover opacity-75"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-[#0b0f19]/80 px-3 py-2 text-center text-[10.5px] font-medium text-white backdrop-blur-sm">
                      Cambiar portada
                    </span>
                  </>
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-1.5 px-4 text-center">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-[#111622] text-gold">
                      <ImagePlus size={16} strokeWidth={1.7} />
                    </span>
                    <span className="text-[11.5px] font-medium text-white">Subir portada</span>
                    <span className="text-[10px] text-muted">Hacé clic para elegir una imagen</span>
                  </span>
                )}
              </label>

              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-[10px] text-muted">
                  Se sube a Supabase Storage junto con la misión.
                </p>
                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoverUrl(undefined)
                      setCoverFile(undefined)
                      setCoverError(null)
                    }}
                    className="shrink-0 text-[10.5px] text-muted transition hover:text-[#e2a297]"
                  >
                    Quitar portada
                  </button>
                )}
              </div>
              {coverError && (
                <p role="alert" className="mt-2 text-[10.5px] text-[#e2a297]">
                  {coverError}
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
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-gold h-10 px-4">
              {isEditing ? (
                <Check size={15} strokeWidth={2} />
              ) : proposalMode ? (
                <Vote size={15} strokeWidth={2} />
              ) : (
                <Plus size={15} strokeWidth={2} />
              )}
              {isEditing
                ? 'Guardar cambios'
                : proposalMode
                  ? 'Enviar a votación'
                  : 'Crear misión'}
            </button>
          </footer>
        </form>
      </div>
    </ModalShell>
  )
}
