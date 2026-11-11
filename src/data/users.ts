export type UserRole = 'admin' | 'member'

export interface User {
  /** Identificador legible usado por la UI: gero, tomi, nico, mateo. */
  id: string
  /** UUID real de `public.profiles.id` en Supabase. */
  profileId: string
  name: string
  role: UserRole
  level: number
  levelName: string
  points: number
  /** XP dentro del nivel actual (para la barra de progreso). */
  xp: number
  /** XP acumulada durante toda la temporada. */
  totalXp: number
  /** XP necesaria para completar el nivel actual. En el nivel máximo vale 0. */
  xpToNext: number
  achievements: number
  /** Foto opcional. Si no existe, se usan las iniciales. */
  avatarUrl?: string
  /** Clases del degradado usado por el avatar de iniciales. */
  accent: string
}

/** Progreso persistido por integrante. `xpTotal` acumula toda la temporada. */
export interface UserProgress {
  points: number
  xpTotal: number
}

export interface LevelDefinition {
  level: number
  minXp: number
  title: string
}

/** Escala oficial de la temporada. */
export const LEVELS: readonly LevelDefinition[] = [
  { level: 1, minXp: 0, title: 'Mono' },
  { level: 2, minXp: 300, title: 'Aprendiz' },
  { level: 3, minXp: 800, title: 'Culto' },
  { level: 4, minXp: 1500, title: 'Genio!' },
  { level: 5, minXp: 2500, title: 'Prime' },
  { level: 6, minXp: 4000, title: 'Líder' },
]

/** Devuelve el nivel que corresponde a una cantidad total de XP. */
export function levelForXp(totalXp: number): LevelDefinition {
  const xp = Math.max(0, Math.round(Number.isFinite(totalXp) ? totalXp : 0))
  let current = LEVELS[0]

  for (const level of LEVELS) {
    if (xp >= level.minXp) current = level
  }

  return current
}

/** Aplica el progreso local sobre los datos base del perfil. */
export function withUserProgress(user: User, progress: UserProgress): User {
  const currentLevel = levelForXp(progress.xpTotal)
  const nextLevel = LEVELS.find((level) => level.minXp > currentLevel.minXp)

  return {
    ...user,
    level: currentLevel.level,
    levelName: currentLevel.title,
    points: progress.points,
    xp: Math.max(0, progress.xpTotal - currentLevel.minXp),
    totalXp: progress.xpTotal,
    xpToNext: nextLevel ? nextLevel.minXp - currentLevel.minXp : 0,
  }
}

/**
 * Los cuatro perfiles de la temporada.
 * El rol de Gero es el único `admin` del proyecto.
 *
 * Cuando conectemos Supabase, esta lista se reemplaza por la tabla `profiles`
 * y `role` pasa a vivir en la base de datos (nunca en el cliente).
 */
export const USERS: User[] = [
  {
    id: 'gero',
    profileId: '',
    name: 'Gero',
    role: 'admin',
    level: 1,
    levelName: 'Mono',
    points: 0,
    xp: 0,
    totalXp: 0,
    xpToNext: 300,
    achievements: 0,
    avatarUrl: '/gero.jpg',
    accent: 'from-[#5a451b] to-[#201a0e]',
  },
  {
    id: 'tomi',
    profileId: '',
    name: 'Tomi',
    role: 'member',
    level: 1,
    levelName: 'Mono',
    points: 0,
    xp: 0,
    totalXp: 0,
    xpToNext: 300,
    achievements: 0,
    avatarUrl: '/tomi.jpg',
    accent: 'from-[#3f4a2c] to-[#172016]',
  },
  {
    id: 'nico',
    profileId: '',
    name: 'Nico',
    role: 'member',
    level: 1,
    levelName: 'Mono',
    points: 0,
    xp: 0,
    totalXp: 0,
    xpToNext: 300,
    achievements: 0,
    avatarUrl: '/nico.jpg',
    accent: 'from-[#2f4050] to-[#131c26]',
  },
  {
    id: 'mateo',
    profileId: '',
    name: 'Mateo',
    role: 'member',
    level: 1,
    levelName: 'Mono',
    points: 0,
    xp: 0,
    totalXp: 0,
    xpToNext: 300,
    achievements: 0,
    avatarUrl: '/mateo.jpg',
    accent: 'from-[#4d3630] to-[#211512]',
  },
]

export function getUser(id: string | null | undefined): User | undefined {
  return USERS.find((user) => user.id === id)
}
