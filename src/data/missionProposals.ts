import type { MapIconFile } from './map'
import type {
  MissionCategory,
  MissionDraft,
  MissionType,
} from './missions'

export type MissionVote = 'yes' | 'no'

export type MissionVotes = Record<string, MissionVote>

/** Una propuesta se resuelve automáticamente a las 24 horas. */
export const MISSION_PROPOSAL_LIFETIME_MS = 24 * 60 * 60 * 1000

export function proposalAgeMs(createdAt: string, now = Date.now()): number {
  const created = new Date(createdAt).getTime()
  if (!Number.isFinite(created)) return 0
  return Math.max(0, now - created)
}

export function proposalRemainingMs(
  createdAt: string,
  now = Date.now(),
): number {
  return Math.max(0, MISSION_PROPOSAL_LIFETIME_MS - proposalAgeMs(createdAt, now))
}

export function isProposalExpired(
  createdAt: string,
  now = Date.now(),
): boolean {
  const created = new Date(createdAt).getTime()
  return Number.isFinite(created) && now - created >= MISSION_PROPOSAL_LIFETIME_MS
}

/** “45 min”, “3 h 12 min” o “1 d 4 h” para la tarjeta de la propuesta. */
export function formatProposalDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60_000))
  const days = Math.floor(totalMinutes / 1_440)
  const hours = Math.floor((totalMinutes % 1_440) / 60)
  const minutes = totalMinutes % 60

  if (days > 0) {
    return hours > 0 ? `${days} d ${hours} h` : `${days} d`
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`
  }
  return `${Math.max(1, minutes)} min`
}

/** Propuesta de misión guardada en `mission_proposals`. */
export interface MissionProposal {
  id: string
  title: string
  description: string
  category: MissionCategory
  type: MissionType
  isGroup: boolean
  isDuo: boolean
  points: number
  xp: number
  assignedTo: string | null
  /** Integrantes asignados por slug. `null` o vacío = los 4. */
  assignedUserIds: string[] | null
  requiresValidation: boolean
  /** URL resuelta para mostrar la portada. */
  imageUrl?: string
  /** Ruta interna dentro del bucket `archive`, si existe. */
  imagePath?: string
  lat: number | null
  lng: number | null
  locationName: string
  mapIcon: MapIconFile
  createdBy: string | null
  createdAt: string
  /** Votos indexados por slug: gero, tomi, nico o mateo. */
  votes: MissionVotes
}

export interface MissionProposalResolution {
  outcome: 'approved' | 'rejected'
  proposal: MissionProposal
  missionId?: string
}

export interface MissionProposalTiebreakResult {
  outcome: 'yes' | 'no'
  number: number
  missionId?: string
}

export function countProposalVotes(votes: MissionVotes): {
  yes: number
  no: number
} {
  let yes = 0
  let no = 0

  for (const vote of Object.values(votes)) {
    if (vote === 'yes') yes += 1
    else if (vote === 'no') no += 1
  }

  return { yes, no }
}

export function isProposalTie(votes: MissionVotes): boolean {
  const { yes, no } = countProposalVotes(votes)
  return yes > 0 && yes === no
}

/** Convierte una propuesta en el borrador que espera el formulario/misiones. */
export function proposalToDraft(proposal: MissionProposal): MissionDraft {
  return {
    title: proposal.title,
    description: proposal.description,
    category: proposal.category,
    type: proposal.type,
    isGroup: proposal.isGroup,
    isDuo: proposal.isDuo,
    points: proposal.points,
    xp: proposal.xp,
    assignedTo: proposal.assignedTo,
    assignedUserIds: proposal.assignedUserIds,
    requiresValidation: proposal.requiresValidation,
    locationLat: proposal.lat,
    locationLng: proposal.lng,
    locationName: proposal.locationName,
    mapIcon: proposal.mapIcon,
    coverUrl: proposal.imagePath ?? proposal.imageUrl,
  }
}
