import type { User } from './users'

/** Ranking individual de la temporada, ordenado por puntos y luego por XP. */
export function getIndividualRanking(users: User[]): User[] {
  return [...users].sort(
    (a, b) =>
      b.points - a.points ||
      b.totalXp - a.totalXp ||
      a.name.localeCompare(b.name),
  )
}

export interface DuoDefinition {
  id: string
  label: string
  /** Nombre corto de la dupla, por ejemplo “Gero + Nico”. */
  formula: string
  memberIds: [string, string]
}

/** Duplas fijas de la temporada. */
export const DUOS: DuoDefinition[] = [
  {
    id: 'duo-1',
    label: 'Dupla 1',
    formula: 'Gero + Nico',
    memberIds: ['gero', 'nico'],
  },
  {
    id: 'duo-2',
    label: 'Dupla 2',
    formula: 'Tomi + Mate',
    memberIds: ['tomi', 'mateo'],
  },
]

export interface DuoRankingEntry extends DuoDefinition {
  members: User[]
  points: number
  totalXp: number
}

/** Puntaje de cada dupla: suma de los puntos de sus dos integrantes. */
export function getDuoRanking(users: User[]): DuoRankingEntry[] {
  return DUOS.map((duo) => {
    const members = duo.memberIds
      .map((id) => users.find((user) => user.id === id))
      .filter((user): user is User => Boolean(user))

    return {
      ...duo,
      members,
      points: members.reduce((total, member) => total + member.points, 0),
      totalXp: members.reduce((total, member) => total + member.totalXp, 0),
    }
  })
}

export interface TeamStat {
  id: string
  label: string
  value: string
  detail: string
  icon: 'users' | 'star' | 'flame' | 'images'
}

export const TEAM_STATS: TeamStat[] = [
  {
    id: 'misiones',
    label: 'Misiones grupales',
    value: '0 / 12',
    detail: 'Completadas en equipo',
    icon: 'users',
  },
  {
    id: 'puntos',
    label: 'Puntos del grupo',
    value: '0',
    detail: 'Todavía sin puntos',
    icon: 'star',
  },
  {
    id: 'racha',
    label: 'Racha del equipo',
    value: '0 días',
    detail: 'Mejor racha: 0 días',
    icon: 'flame',
  },
  {
    id: 'archivo',
    label: 'Recuerdos guardados',
    value: '0',
    detail: 'Fotos y videos en el Archivo',
    icon: 'images',
  },
]

export const TEAM_PROGRESS = {
  completed: 0,
  target: 50,
  percent: 0,
} as const

export const TEAM_BREAKDOWN = [
  { label: 'Misiones', value: '0 / 50', percent: 0 },
  { label: 'Logros del grupo', value: '0 / 12', percent: 0 },
  { label: 'Días activos', value: '0 / 85', percent: 0 },
] as const
