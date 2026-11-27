import type { MapIconFile } from './map'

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
  points: number
  xp: number
  /** Perfil exclusivo de la misión. `null` significa global para todos. */
  assignedTo: string | null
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

export function iconForMission(input: Pick<MissionDraft, 'category' | 'isGroup'>): MissionIcon {
  if (input.isGroup) return 'users'
  return CATEGORY_ICON[input.category]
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
