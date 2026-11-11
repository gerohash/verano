/** Fechas y datos fijos de la temporada. */
export const SEASON = {
  name: 'Temporada 2026',
  project: 'Summer Project 2026–2027',
  startLabel: '15 de diciembre de 2026',
  endLabel: '8 de marzo de 2027',
  start: new Date(2026, 11, 15, 0, 0, 0),
  end: new Date(2027, 2, 8, 23, 59, 59),
  totalDays: 85,
} as const

const DAY_MS = 86_400_000

export type SeasonStatus = 'upcoming' | 'active' | 'closed'

export interface SeasonInfo {
  status: SeasonStatus
  /** Días que se muestran en el widget: 85 antes de arrancar, luego los que faltan. */
  daysLeft: number
  daysUntilStart: number
  daysUntilEnd: number
  dayNumber: number
  statusLabel: string
  widgetCopy: string
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function getSeasonInfo(now: Date = new Date()): SeasonInfo {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const start = new Date(SEASON.start.getFullYear(), SEASON.start.getMonth(), SEASON.start.getDate()).getTime()
  const end = new Date(SEASON.end.getFullYear(), SEASON.end.getMonth(), SEASON.end.getDate()).getTime()

  const status: SeasonStatus = today < start ? 'upcoming' : today > end ? 'closed' : 'active'
  const daysUntilEnd = clamp(Math.ceil((end - today) / DAY_MS), 0, SEASON.totalDays)
  const daysUntilStart = Math.max(0, Math.ceil((start - today) / DAY_MS))
  const dayNumber = status === 'active' ? clamp(Math.floor((today - start) / DAY_MS) + 1, 1, SEASON.totalDays) : 0

  return {
    status,
    daysLeft: status === 'closed' ? 0 : status === 'upcoming' ? SEASON.totalDays : daysUntilEnd,
    daysUntilStart,
    daysUntilEnd,
    dayNumber,
    statusLabel:
      status === 'active' ? 'Temporada en curso' : status === 'upcoming' ? 'La temporada está por comenzar' : 'Temporada cerrada',
    widgetCopy:
      status === 'active'
        ? 'Todavía queda mucho por vivir.'
        : status === 'upcoming'
          ? `Arranca el ${SEASON.startLabel}.`
          : 'La temporada terminó. Ahora, el archivo.',
  }
}
