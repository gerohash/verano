export const ACHIEVEMENT_TYPES = ['Normal', 'Oro', 'Secreto'] as const
export type AchievementType = (typeof ACHIEVEMENT_TYPES)[number]

export const ACHIEVEMENT_ICONS = [
  'footprints',
  'users',
  'sun',
  'sunrise',
  'camera',
  'chef',
  'book',
  'bike',
  'piggy',
  'tent',
  'trophy',
  'sparkles',
  'compass',
  'mountain',
] as const
export type AchievementIcon = (typeof ACHIEVEMENT_ICONS)[number]

export const ACHIEVEMENT_COLORS = [
  { name: 'Oro', value: '#e5c158' },
  { name: 'Menta', value: '#84d7b6' },
  { name: 'Cielo', value: '#7cb8e8' },
  { name: 'Rosa', value: '#e2a297' },
  { name: 'Violeta', value: '#a99be0' },
  { name: 'Naranja', value: '#d99a6c' },
  { name: 'Plata', value: '#b8c4d6' },
  { name: 'Coral', value: '#e08a7a' },
] as const

/** Reglas que pueden desbloquear un logro automáticamente. */
export const ACHIEVEMENT_CRITERIA = [
  { value: 'manual', label: 'Manual · solo cuando Gero lo asigne' },
  { value: 'first_mission', label: 'Completar la primera misión' },
  { value: 'first_group_mission', label: 'Completar una misión grupal' },
  { value: 'missions_5', label: 'Completar 5 misiones' },
  { value: 'missions_10', label: 'Completar 10 misiones' },
  { value: 'missions_25', label: 'Completar 25 misiones' },
  { value: 'points_100', label: 'Alcanzar 100 puntos' },
  { value: 'points_250', label: 'Alcanzar 250 puntos' },
  { value: 'points_500', label: 'Alcanzar 500 puntos' },
  { value: 'level_2', label: 'Alcanzar el nivel 2 · Aprendiz' },
  { value: 'level_3', label: 'Alcanzar el nivel 3 · Culto' },
  { value: 'level_4', label: 'Alcanzar el nivel 4 · Genio!' },
  { value: 'level_5', label: 'Alcanzar el nivel 5 · Prime' },
  { value: 'level_6', label: 'Alcanzar el nivel 6 · Líder' },
] as const
export type AchievementCriteria = (typeof ACHIEVEMENT_CRITERIA)[number]['value']

const CRITERIA_VALUES = new Set<string>(
  ACHIEVEMENT_CRITERIA.map((criterion) => criterion.value),
)

export function isAchievementCriteria(value: unknown): value is AchievementCriteria {
  return typeof value === 'string' && CRITERIA_VALUES.has(value)
}

export interface AchievementDraft {
  title: string
  description: string
  xp: number
  points: number
  type: AchievementType
  color: string
  icon: AchievementIcon
  /** Condición automática o `manual` para asignarlo desde el panel. */
  criteria: AchievementCriteria
  /** Oculta la identidad del logro hasta que el integrante lo desbloquee. */
  isSecret: boolean
  imageUrl?: string
  /** Archivo elegido en el formulario, antes de subirlo a Storage. */
  imageFile?: File
}

export interface Achievement extends AchievementDraft {
  id: string
  createdAt: string
  /** Ruta interna de la imagen dentro del bucket `archive`, si existe. */
  imagePath?: string
  /** IDs de los usuarios que ya lo consiguieron. */
  earnedBy: string[]
}

export function getEarnedAchievements(
  achievements: Achievement[],
  userId: string,
): Achievement[] {
  return achievements.filter((achievement) => achievement.earnedBy.includes(userId))
}

export function countEarnedAchievements(
  achievements: Achievement[],
  userId: string,
): number {
  return getEarnedAchievements(achievements, userId).length
}
