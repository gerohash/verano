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
