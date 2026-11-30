/** Centro y zoom iniciales del mapa de la temporada. */
export const CIPOLLETTI = {
  lat: -38.9339,
  lng: -67.9903,
  zoom: 14,
} as const

export const CIPOLLETTI_CENTER: [number, number] = [CIPOLLETTI.lat, CIPOLLETTI.lng]

export const MAP_TILE_URL =
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

export const MAP_LABEL_TILE_URL =
  ''

export const MAP_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'

/**
 * Los siete íconos ya vienen con su fondo, borde y color.
 * El archivo se guarda tal cual en Supabase (`1.png`, `2.png`, …).
 */
export const MAP_ICONS = [
  {
    file: '1.png',
    label: 'Dinero',
    category: 'Dinero',
    color: '#4ade80',
    description: 'Plata, ahorro y objetivos',
  },
  {
    file: '2.png',
    label: 'Aventura',
    category: 'Aventura',
    color: '#38bdf8',
    description: 'Salir a explorar',
  },
  {
    file: '3.png',
    label: 'Cultura',
    category: 'Cultura',
    color: '#a78bfa',
    description: 'Música, arte y libros',
  },
  {
    file: '4.png',
    label: 'Deporte',
    category: 'Deporte',
    color: '#f87171',
    description: 'Moverse y competir',
  },
  {
    file: '5.png',
    label: 'Fiesta',
    category: 'Fiesta',
    color: '#f472b6',
    description: 'Noche, baile y amigos',
  },
  {
    file: '6.png',
    label: 'Casa nuestra',
    category: 'Casa nuestra',
    color: '#fb7185',
    description: 'Gero, Tomi, Nico y Mateo',
  },
  {
    file: '7.png',
    label: 'Casa de amigos',
    category: 'Casa de amigos',
    color: '#94a3b8',
    description: 'Lugares importantes',
  },
] as const

export type MapIconFile = (typeof MAP_ICONS)[number]['file']
export type MapIconOption = (typeof MAP_ICONS)[number]
export type MapIconKind = MapIconOption['category']

export const MISSION_MAP_CATEGORIES = [
  'Dinero',
  'Aventura',
  'Cultura',
  'Deporte',
  'Fiesta',
] as const

export type MapCategory = (typeof MISSION_MAP_CATEGORIES)[number]
export type MissionMapFilter =
  | 'Todas'
  | MapCategory
  | 'Grupales'
  | 'Personales'

export function isMapCategory(value: unknown): value is MapCategory {
  return MISSION_MAP_CATEGORIES.includes(value as MapCategory)
}

export function isMapIconFile(value: unknown): value is MapIconFile {
  return MAP_ICONS.some((option) => option.file === value)
}

/** Acepta `1`, `1.png` o una ruta y devuelve un archivo válido. */
export function normalizeMapIcon(
  value: unknown,
  fallback: MapIconFile = '2.png',
): MapIconFile {
  if (typeof value === 'string') {
    const match = value.match(/[1-7]/)
    if (match) {
      const file = `${match[0]}.png`
      if (isMapIconFile(file)) return file
    }
  }

  return fallback
}

export function mapIconOption(value: unknown): MapIconOption {
  const file = normalizeMapIcon(value)
  return MAP_ICONS.find((option) => option.file === file) ?? MAP_ICONS[1]
}

export function mapIconSrc(value: unknown): string {
  return `/map-icons/${normalizeMapIcon(value)}`
}

/**
 * Normaliza nombres y sinónimos de categorías del Archivo y de las misiones.
 * No distingue mayúsculas, tildes, guiones ni espacios de más.
 */
function categoryKey(category: string): string {
  return category
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function defaultMapIconForCategory(category: string): MapIconFile {
  switch (categoryKey(category)) {
    case 'dinero':
    case 'plata':
    case 'ahorro':
    case 'ahorros':
    case 'finanzas':
    case 'guita':
      return '1.png'

    case 'cultura':
    case 'arte':
    case 'musica':
    case 'libros':
    case 'lectura':
      return '3.png'

    case 'deporte':
    case 'deportes':
    case 'gym':
    case 'gimnasio':
    case 'futbol':
    case 'entrenamiento':
      return '4.png'

    case 'joda':
    case 'jodas':
    case 'fiesta':
    case 'fiestas':
    case 'salida':
    case 'salidas':
    case 'noche':
    case 'boliche':
    case 'previa':
    case 'previas':
    case 'bar':
      return '5.png'

    case 'casa nuestra':
    case 'nuestra casa':
    case 'casa de los pibes':
    case 'casa de gero':
    case 'casa de tomi':
    case 'casa de nico':
    case 'casa de mateo':
    case 'cocina':
    case 'comida':
    case 'asado':
    case 'asados':
      return '6.png'

    case 'casa de amigos':
    case 'casa de amigo':
    case 'casa amigos':
    case 'casa de un amigo':
    case 'otro':
    case 'otros':
    case 'otra':
    case 'otras':
    case 'varios':
      return '7.png'

    case 'aventura':
    case 'aventuras':
    case 'viaje':
    case 'viajes':
    case 'excursion':
    case 'excursiones':
    case 'explorar':
      return '2.png'

    default:
      return '2.png'
  }
}

export function missionCategoryToMapCategory(category: string): MapIconKind {
  switch (categoryKey(category)) {
    case 'dinero':
    case 'plata':
    case 'ahorro':
    case 'ahorros':
    case 'finanzas':
    case 'guita':
      return 'Dinero'

    case 'cultura':
    case 'arte':
    case 'musica':
    case 'libros':
    case 'lectura':
      return 'Cultura'

    case 'deporte':
    case 'deportes':
    case 'gym':
    case 'gimnasio':
    case 'futbol':
    case 'entrenamiento':
      return 'Deporte'

    case 'joda':
    case 'jodas':
    case 'fiesta':
    case 'fiestas':
    case 'salida':
    case 'salidas':
    case 'noche':
    case 'boliche':
    case 'previa':
    case 'previas':
    case 'bar':
      return 'Fiesta'

    case 'casa nuestra':
    case 'nuestra casa':
    case 'casa de los pibes':
    case 'casa de gero':
    case 'casa de tomi':
    case 'casa de nico':
    case 'casa de mateo':
    case 'cocina':
    case 'comida':
    case 'asado':
    case 'asados':
      return 'Casa nuestra'

    case 'casa de amigos':
    case 'casa de amigo':
    case 'casa amigos':
    case 'casa de un amigo':
    case 'otro':
    case 'otros':
    case 'otra':
    case 'otras':
    case 'varios':
      return 'Casa de amigos'

    case 'aventura':
    case 'aventuras':
    case 'viaje':
    case 'viajes':
    case 'excursion':
    case 'excursiones':
    case 'explorar':
      return 'Aventura'

    default:
      return 'Aventura'
  }
}

/**
 * La categoría visible en el mapa sale del ícono elegido.
 * Si el admin usa una casa (6/7), usamos la categoría real de la misión.
 */
export function mapCategoryForMission(input: {
  mapIcon?: string | null
  category: string
}): MapIconKind {
  const option = mapIconOption(input.mapIcon)
  if (isMapCategory(option.category)) return option.category
  return missionCategoryToMapCategory(input.category)
}

export const MAP_PLACE_CATEGORIES = [
  {
    value: 'casa_nuestra',
    label: 'Casa nuestra',
    plural: 'Casas nuestras',
    description: 'Las casas de los cuatro.',
    defaultIcon: '6.png',
  },
  {
    value: 'casa_amigo',
    label: 'Casa de amigos',
    plural: 'Casas de amigos',
    description: 'Casas y lugares importantes.',
    defaultIcon: '7.png',
  },
  {
    value: 'spot',
    label: 'Spot',
    plural: 'Spots',
    description: 'Fiesta, deporte, cultura o aventura.',
    defaultIcon: '2.png',
  },
] as const

export type MapPlaceCategory = (typeof MAP_PLACE_CATEGORIES)[number]['value']
export type PlaceMapFilter = 'Todos' | MapPlaceCategory

export interface MapPlace {
  id: string
  title: string
  description: string
  icon: MapIconFile
  category: MapPlaceCategory
  lat: number
  lng: number
  createdBy: string | null
  createdAt: string
}

export interface MapPlaceDraft {
  title: string
  description: string
  icon: MapIconFile
  category: MapPlaceCategory
  lat: number
  lng: number
}

export function normalizeMapPlaceCategory(
  value: unknown,
  icon?: unknown,
): MapPlaceCategory {
  if (value === 'casa_nuestra' || value === 'casa_amigo' || value === 'spot') {
    return value
  }

  const file = normalizeMapIcon(icon)
  if (file === '6.png') return 'casa_nuestra'
  if (file === '7.png') return 'casa_amigo'
  return 'spot'
}

export function mapPlaceCategoryLabel(category: MapPlaceCategory): string {
  return (
    MAP_PLACE_CATEGORIES.find((option) => option.value === category)?.label ??
    'Spot'
  )
}

export function mapPlaceCategoryPlural(category: MapPlaceCategory): string {
  return (
    MAP_PLACE_CATEGORIES.find((option) => option.value === category)?.plural ??
    'Spots'
  )
}

export interface MapPlayer {
  profileId: string
  slug: string
  name: string
  avatarUrl?: string
  accent?: string
  lat: number | null
  lng: number | null
  lastSeenAt: string | null
}

export type GeolocationStatus = 'idle' | 'locating' | 'watching' | 'error'

/** Distancia aproximada en metros entre dos coordenadas. */
export function distanceInMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const earthRadius = 6_371_000
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const lat1 = (a.lat * Math.PI) / 180
  const lat2 = (b.lat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * earthRadius * Math.asin(Math.sqrt(h))
}