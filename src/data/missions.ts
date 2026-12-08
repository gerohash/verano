import type { MapIconFile } from './map'
import type { User } from './users'

export const MISSION_CATEGORIES = ['Cultura', 'Deportes', 'Dinero', 'Aventuras'] as const
export type MissionCategory = (typeof MISSION_CATEGORIES)[number]

export const MISSION_TYPES = ['Principal', 'Secundaria', 'Espontánea'] as const
export type MissionType = (typeof MISSION_TYPES)[number]

export type MissionStatus = 'available' | 'progress' | 'pending' | 'done'

export type MissionValidationStatus = 'pending' | 'approved'

export type MissionIcon =
  | 'gamepad'
  | 'bike'
  | 'piggy'
  | 'sunrise'
  | 'users'
  | 'book'
  | 'mountain'

export interface MissionProgress {
  current: number
  total: number
  /** Etiqueta opcional, por ejemplo “40 € de 100 € ahorrados”. */
  label?: string
}

/** Datos editables desde el panel de administrador. */
export interface MissionDraft {
  title: string
  description: string
  category: MissionCategory
  type: MissionType
  isGroup: boolean
  /** Misión 2v2: al completarla, los puntos se acreditan a cada asignado. */
  isDuo?: boolean
  points: number
  xp: number
  /**
   * Perfil exclusivo legacy (UUID de `profiles.id`). Se conserva para que las
   * misiones personales antiguas sigan funcionando.
   */
  assignedTo: string | null
  /**
   * Integrantes asignados por slug (gero, tomi, nico, mateo).
   * `null` o vacío significa que la misión es para los 4.
   */
  assignedUserIds?: string[] | null
  /** Si está activo, la completa queda pendiente de aprobación de otro integrante. */
  requiresValidation: boolean
  /** Punto opcional del mapa de Cipolletti. */
  locationLat: number | null
  locationLng: number | null
  locationName: string
  /** Archivo de `/public/map-icons/` elegido para el mapa. */
  mapIcon: MapIconFile
  coverUrl?: string
  /** Archivo elegido en el formulario, antes de subirlo a Storage. */
  coverFile?: File
}

/** Estado de una misión para un integrante concreto. */
export interface MissionUserState {
  status: 'progress' | 'done'
  validationStatus: MissionValidationStatus
  completedOn?: string
}

/** Entrega pendiente de aprobación para otro integrante. */
export interface MissionValidationRequest {
  profileId: string
  slug?: string
  name: string
  completedOn?: string
}

/** Misión tal como se guarda: el avance vive separado por usuario. */
export interface Mission extends MissionDraft {
  id: string
  icon: MissionIcon
  createdAt: string
  /** Ruta interna de la portada dentro del bucket `archive`, si existe. */
  coverPath?: string
  progress?: MissionProgress
  /** Texto corto para misiones disponibles. */
  meta?: string
  /** Estados individuales. Si un usuario no aparece, la misión está disponible. */
  userStates: Record<string, MissionUserState>
  /** Entregas de esta misión que esperan la aprobación de otro integrante. */
  pendingValidations: MissionValidationRequest[]
  /** Nombre legible del perfil asignado, si la misión es personal. */
  assignedToName?: string
  assignedToSlug?: string
  /** Las misiones grupales completadas por un admin cuentan para todos. */
  groupCompleted?: boolean
  groupCompletedOn?: string
  groupCompletedBy?: string
}

/** Misión resuelta para la sesión activa. */
export interface MissionView extends Mission {
  status: MissionStatus
  completedOn?: string
}

const CATEGORY_ICON: Record<MissionCategory, MissionIcon> = {
  Cultura: 'book',
  Deportes: 'bike',
  Dinero: 'piggy',
  Aventuras: 'mountain',
}

export function iconForMission(
  input: Pick<MissionDraft, 'category' | 'isGroup' | 'isDuo'>,
): MissionIcon {
  if (input.isGroup || input.isDuo) return 'users'
  return CATEGORY_ICON[input.category]
}

/** Datos mínimos para resolver la audiencia de una misión o propuesta. */
export interface MissionAudienceInput {
  assignedUserIds?: string[] | null
  /** UUID legacy de `profiles.id` (misiones personales antiguas). */
  assignedTo?: string | null
  /** Slug ya resuelto por el contexto, cuando existe. */
  assignedToSlug?: string
}

function participantToken(value: string): string {
  const token = value.trim().toLowerCase()
  return token === 'mate' ? 'mateo' : token
}

/**
 * Normaliza una lista de asignados a slugs canónicos. Acepta slugs, nombres
 * ("Gero", "Mateo") y el alias "Mate". Devuelve `null` para "los 4".
 */
export function normalizeAssignedUserIds(
  value: unknown,
  users: Array<Pick<User, 'id' | 'name'>> = [],
): string[] | null {
  if (!Array.isArray(value)) return null

  const normalized: string[] = []

  for (const raw of value) {
    if (typeof raw !== 'string') continue
    const token = participantToken(raw)
    if (!token) continue

    const member = users.find(
      (user) =>
        user.id.toLowerCase() === token ||
        user.name.toLowerCase() === token,
    )

    const slug = member?.id ?? token
    if (!normalized.includes(slug)) normalized.push(slug)
  }

  return normalized.length > 0 ? normalized : null
}

/**
 * IDs de los integrantes a los que aplica la misión. Si no hay asignados
 * nuevos, mantiene compatibilidad con `assignedTo` y, si tampoco existe,
 * devuelve los 4 integrantes.
 */
export function getMissionAudienceIds(
  mission: MissionAudienceInput,
  users: Array<Pick<User, 'id' | 'name' | 'profileId'>>,
): string[] {
  const assigned = normalizeAssignedUserIds(mission.assignedUserIds, users)
  if (assigned) return assigned

  if (mission.assignedToSlug) return [mission.assignedToSlug]

  if (mission.assignedTo) {
    const legacyMember = users.find(
      (user) => user.profileId === mission.assignedTo,
    )
    if (legacyMember) return [legacyMember.id]
  }

  return users.map((user) => user.id)
}

/** Integrantes concretos a los que aplica la misión. */
export function getMissionAssignedMembers(
  mission: MissionAudienceInput,
  users: User[],
): User[] {
  const audience = new Set(getMissionAudienceIds(mission, users))
  return users.filter((user) => audience.has(user.id))
}

/** `true` si la misión es para los 4 (sin restricción de audiencia). */
export function isMissionForEveryone(
  mission: MissionAudienceInput,
  users: Array<Pick<User, 'id' | 'name' | 'profileId'>>,
): boolean {
  const audience = getMissionAudienceIds(mission, users)
  return users.length === 0 || audience.length >= users.length
}

/** `true` si el integrante está incluido en la audiencia de la misión. */
export function isMissionAssignedToUser(
  mission: MissionAudienceInput,
  userId: string | null | undefined,
  users: Array<Pick<User, 'id' | 'name' | 'profileId'>>,
): boolean {
  if (!userId) return false
  const audience = getMissionAudienceIds(mission, users)
  if (audience.length === 0) return true
  return audience.includes(userId)
}

/** Resuelve el estado de una misión para un integrante concreto. */
export function resolveMissionForUser(
  mission: Mission,
  userId: string | null | undefined,
): MissionView {
  if (mission.groupCompleted) {
    return {
      ...mission,
      status: 'done',
      completedOn: mission.groupCompletedOn,
    }
  }

  const state = userId ? mission.userStates[userId] : undefined
  if (!state) {
    return {
      ...mission,
      status: 'available',
      completedOn: undefined,
    }
  }

  return {
    ...mission,
    status:
      state.status === 'done' && state.validationStatus === 'pending'
        ? 'pending'
        : state.status,
    completedOn: state.completedOn,
  }
}
