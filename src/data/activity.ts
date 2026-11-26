import type { ArchiveMediaType } from './archive'

export type ActivityKind =
  | 'mission'
  | 'mission-created'
  | 'achievement'
  | 'archive'

export interface ActivityEvent {
  id: string
  kind: ActivityKind
  /** UUID del perfil que realizó la acción. */
  actorProfileId: string
  occurredAt: string
  /** Título de la misión, logro o recuerdo. */
  title: string
  xp: number
  points: number
  /** Perfil asignado, solo para misiones personales creadas. */
  assignedToProfileId?: string
  mediaType?: ArchiveMediaType
  href: string
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** Tiempo relativo compacto para la bitácora: “hace 5 min”, “ayer”, “12 nov”. */
export function formatActivityRelativeTime(
  isoDate: string,
  now = Date.now(),
): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '—'

  const diff = Math.max(0, now - date.getTime())
  if (diff < MINUTE) return 'ahora'

  const minutes = Math.floor(diff / MINUTE)
  if (minutes < 60) return `hace ${minutes} min`

  const hours = Math.floor(diff / HOUR)
  if (hours < 24) return `hace ${hours} h`

  const days = Math.max(
    1,
    Math.round(
      (startOfLocalDay(new Date(now)) - startOfLocalDay(date)) / DAY,
    ),
  )
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days} días`

  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
  })
    .format(date)
    .replace('.', '')
}
