export interface FastestMissionRecord {
  title: string
  time: string
}

export interface ProfileDetails {
  favoriteCategory: string
  fastestMission: FastestMissionRecord
  archiveContributions: number
  featuredAchievementIds: string[]
  heatmapSeed: number
}

/**
 * El perfil arranca sin récords ni actividad simulada.
 * Cuando llegue Supabase, estos datos saldrán de `profiles` y `records`.
 */
export const PROFILE_DETAILS: Record<string, ProfileDetails> = {
  gero: {
    favoriteCategory: 'Sin definir',
    fastestMission: { title: 'Todavía sin récord', time: '—' },
    archiveContributions: 0,
    featuredAchievementIds: [],
    heatmapSeed: 0,
  },
  tomi: {
    favoriteCategory: 'Sin definir',
    fastestMission: { title: 'Todavía sin récord', time: '—' },
    archiveContributions: 0,
    featuredAchievementIds: [],
    heatmapSeed: 0,
  },
  nico: {
    favoriteCategory: 'Sin definir',
    fastestMission: { title: 'Todavía sin récord', time: '—' },
    archiveContributions: 0,
    featuredAchievementIds: [],
    heatmapSeed: 0,
  },
  mateo: {
    favoriteCategory: 'Sin definir',
    fastestMission: { title: 'Todavía sin récord', time: '—' },
    archiveContributions: 0,
    featuredAchievementIds: [],
    heatmapSeed: 0,
  },
}

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4

export interface HeatmapDay {
  index: number
  date: Date
  label: string
  title: string
  level: HeatmapLevel
  active: boolean
}

export interface HeatmapWeek {
  monthLabel: string | null
  days: Array<HeatmapDay | null>
}

export interface HeatmapData {
  days: HeatmapDay[]
  weeks: HeatmapWeek[]
  activeDays: number
  longestStreak: number
}

const SEASON_START = Date.UTC(2026, 11, 15)
const HEATMAP_DAYS = 85

function mulberry32(seed: number) {
  let value = seed

  return () => {
    value |= 0
    value = (value + 0x6d2b79f5) | 0
    let result = Math.imul(value ^ (value >>> 15), 1 | value)
    result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296
  }
}

function levelFromRoll(roll: number): HeatmapLevel {
  if (roll < 0.3) return 0
  if (roll < 0.55) return 1
  if (roll < 0.76) return 2
  if (roll < 0.91) return 3
  return 4
}

const dayFormatter = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

const monthFormatter = new Intl.DateTimeFormat('es-AR', {
  month: 'short',
  timeZone: 'UTC',
})

/**
 * Genera una actividad determinística para cada integrante.
 * El seed 0 representa un perfil limpio, sin actividad registrada.
 */
export function buildHeatmap(seed: number): HeatmapData {
  const random = mulberry32(seed)
  const days: HeatmapDay[] = []

  for (let index = 0; index < HEATMAP_DAYS; index += 1) {
    const date = new Date(SEASON_START)
    date.setUTCDate(date.getUTCDate() + index)
    const level = seed > 0 ? levelFromRoll(random()) : 0
    const active = level > 0
    const label = dayFormatter.format(date)

    days.push({
      index,
      date,
      label,
      title: `${label} · ${active ? 'Activo' : 'Sin actividad'}`,
      level,
      active,
    })
  }

  const activeDays = days.filter((day) => day.active).length
  let longestStreak = 0
  let currentStreak = 0

  for (const day of days) {
    currentStreak = day.active ? currentStreak + 1 : 0
    longestStreak = Math.max(longestStreak, currentStreak)
  }

  // La primera semana arranca el martes 15/12; el grid empieza en lunes.
  const startOffset = (new Date(SEASON_START).getUTCDay() + 6) % 7
  const cells: Array<HeatmapDay | null> = [
    ...Array.from({ length: startOffset }, () => null),
    ...days,
  ]

  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: HeatmapWeek[] = []
  let previousMonth = -1

  for (let index = 0; index < cells.length; index += 7) {
    const weekDays = cells.slice(index, index + 7)
    const firstDay = weekDays.find((day): day is HeatmapDay => Boolean(day))
    let monthLabel: string | null = null

    if (firstDay && firstDay.date.getUTCMonth() !== previousMonth) {
      previousMonth = firstDay.date.getUTCMonth()
      monthLabel = monthFormatter.format(firstDay.date).replace('.', '').toUpperCase()
    }

    weeks.push({ monthLabel, days: weekDays })
  }

  return { days, weeks, activeDays, longestStreak }
}
