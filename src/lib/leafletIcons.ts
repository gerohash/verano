import { divIcon, icon, type DivIcon, type Icon } from 'leaflet'
import {
  normalizeMapIcon,
  type MapIconFile,
  type MapPlayer,
} from '../data/map'

const markerIcons = new Map<MapIconFile, Icon>()
const playerIcons = new Map<string, DivIcon>()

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
