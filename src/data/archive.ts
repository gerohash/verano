export const ARCHIVE_CATEGORIES = [
  'Aventuras',
  'Deportes',
  'Cocina',
  'Joda',
  'Viaje',
  'Otro',
] as const
export type ArchiveCategory = (typeof ARCHIVE_CATEGORIES)[number]

export const ARCHIVE_MEDIA_TYPES = ['Video', 'Foto'] as const
export type ArchiveMediaType = (typeof ARCHIVE_MEDIA_TYPES)[number]

/** Límite configurado en el bucket privado `archive` (50 MB). */
export const ARCHIVE_MAX_BUCKET_FILE_SIZE = 52_428_800

export interface ArchiveDraft {
  /** Nombre personalizado que se muestra en la galería. */
  title: string
  type: ArchiveMediaType
  category: ArchiveCategory
  /** Nombre original del archivo elegido. Solo se guardan metadatos. */
  fileName: string
  mimeType: string
  fileSize: number
  /** Archivo real elegido en el modal, listo para subir a Storage. */
  file?: File
  /** Coordenadas opcionales para mostrar la foto en el mapa. */
  lat?: number
  lng?: number
  /** Referencia corta del lugar donde se sacó la foto. */
  locationLabel?: string
}

export interface ArchiveItem extends Omit<ArchiveDraft, 'file'> {
  id: string
  authorId: string
  createdAt: string
  /** Ruta dentro del bucket privado `archive`. */
  storagePath?: string
  /** URL firmada resuelta al cargar la galería. */
  publicUrl?: string
}

export interface ArchiveCoordinates {
  lat: number
  lng: number
}

/** Devuelve el punto del mapa solo cuando ambas coordenadas son válidas. */
export function archiveLocation(
  item: Pick<ArchiveItem, 'lat' | 'lng'>,
): ArchiveCoordinates | null {
  if (
    typeof item.lat !== 'number' ||
    typeof item.lng !== 'number' ||
    !Number.isFinite(item.lat) ||
    !Number.isFinite(item.lng)
  ) {
    return null
  }

  return { lat: item.lat, lng: item.lng }
}

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

/**
 * El Archivo arranca vacío: la temporada todavía no tiene recuerdos.
 * Los archivos reales se van a guardar en Supabase Storage.
 */
export const INITIAL_ARCHIVE: ArchiveItem[] = []

/** Fecha corta para las tarjetas: “20 Dic”. */
export function formatArchiveDate(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '—'
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`
}

export function formatArchiveFullDate(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 }).format(
    bytes / (1024 * 1024),
  )} MB`
}
