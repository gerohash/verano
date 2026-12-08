import type { MapIconFile } from './map'
import type {
  MissionCategory,
  MissionDraft,
  MissionType,
} from './missions'

export type MissionVote = 'yes' | 'no'

export type MissionVotes = Record<string, MissionVote>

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
  return yes === 2 && no === 2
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
