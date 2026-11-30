import { divIcon, icon, type DivIcon, type Icon } from 'leaflet'
import {
  defaultMapIconForCategory,
  mapIconOption,
  mapIconSrc,
  normalizeMapIcon,
  type MapIconFile,
  type MapPlayer,
} from '../data/map'

const markerIcons = new Map<MapIconFile, Icon>()
const playerIcons = new Map<string, DivIcon>()
const photoIcons = new Map<string, DivIcon>()

/** Ícono de 40×40 para misiones y lugares fijos. */
export function mapMarkerIcon(value: unknown): Icon {
  const file = normalizeMapIcon(value)
  const cached = markerIcons.get(file)
  if (cached) return cached

  const next = icon({
    iconUrl: `/map-icons/${file}`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20],
    className: 'map-marker-icon',
  })
  markerIcons.set(file, next)
  return next
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

/** Marcador circular del radar: rosa para vos, azul para el resto. */
export function playerMarkerIcon(
  player: MapPlayer,
  isCurrentUser: boolean,
): DivIcon {
  const key = `${player.profileId}:${isCurrentUser}:${player.avatarUrl ?? ''}:${player.name}`
  const cached = playerIcons.get(key)
  if (cached) return cached

  const initial = escapeHtml(player.name.trim().charAt(0).toUpperCase() || '?')
  const avatar = player.avatarUrl
    ? `<img src="${escapeHtml(player.avatarUrl)}" alt="" draggable="false" />`
    : `<span class="map-player-avatar__initial">${initial}</span>`

  const next = divIcon({
    className: 'map-player-icon',
    html: `<span class="map-player-avatar ${isCurrentUser ? 'is-me' : 'is-other'}">${avatar}</span>`,
    iconSize: [46, 46],
    iconAnchor: [23, 23],
  })

  playerIcons.set(key, next)
  return next
}

interface PhotoMarkerSource {
  id: string
  title: string
  publicUrl?: string
  category: string
}

const PHOTO_FALLBACK = `
  <span class="map-photo-marker__fallback" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/>
      <circle cx="12" cy="13" r="3.2"/>
    </svg>
  </span>
`

/** Marcador circular con la miniatura y el ícono de categoría de una foto. */
export function photoMarkerIcon(photo: PhotoMarkerSource): DivIcon {
  const iconFile = defaultMapIconForCategory(photo.category)
  const option = mapIconOption(iconFile)
  const key = `${photo.id}:${photo.publicUrl ?? ''}:${iconFile}`
  const cached = photoIcons.get(key)
  if (cached) return cached

  const image = photo.publicUrl
    ? `<img src="${escapeHtml(photo.publicUrl)}" alt="${escapeHtml(photo.title)}" draggable="false" />`
    : PHOTO_FALLBACK
  const accent = escapeHtml(option.color)
  const badgeSrc = escapeHtml(mapIconSrc(iconFile))

  const next = divIcon({
    className: 'map-photo-icon',
    html: `
      <div class="map-photo-marker" style="--photo-accent: ${accent}">
        <span class="map-photo-marker__circle">${image}</span>
        <span
          class="map-photo-marker__badge"
          style="border-color: ${accent}; box-shadow: 0 0 8px ${accent}66;"
          title="${escapeHtml(photo.category)}"
        >
          <img src="${badgeSrc}" alt="" draggable="false" />
        </span>
        <span class="map-photo-marker__tail" aria-hidden="true"></span>
      </div>
    `,
    iconSize: [44, 52],
    iconAnchor: [22, 52],
    popupAnchor: [0, -48],
  })

  photoIcons.set(key, next)
  return next
}
