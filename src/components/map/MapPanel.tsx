import { useEffect, useState, type ReactNode } from 'react'
import {
  Camera,
  ChevronRight,
  Eye,
  EyeOff,
  Flag,
  Loader2,
  LocateFixed,
  MapPin,
  Radio,
  Star,
  X,
  Zap,
} from 'lucide-react'
import { formatActivityRelativeTime } from '../../data/activity'
import {
  formatArchiveDate,
  type ArchiveItem,
} from '../../data/archive'
import { getUser } from '../../data/users'
import {
  MAP_PLACE_CATEGORIES,
  MISSION_MAP_CATEGORIES,
  defaultMapIconForCategory,
  mapCategoryForMission,
  mapIconOption,
  mapIconSrc,
  mapPlaceCategoryLabel,
  type GeolocationStatus,
  type MapCategory,
  type MapPlace,
  type MapPlaceCategory,
  type MapPlayer,
  type MissionMapFilter,
  type PlaceMapFilter,
} from '../../data/map'
import type { MissionView } from '../../data/missions'
import { cn } from '../../lib/cn'

interface MapPanelProps {
  open: boolean
  onClose: () => void
  missions: MissionView[]
  places: MapPlace[]
  photos: ArchiveItem[]
  photosVisible: boolean
  totalMissions: number
  totalPlaces: number
  players: MapPlayer[]
  currentProfileId: string | null
  selectedKind: 'mission' | 'place' | null
  selectedId: string | null
  selectedPhotoId: string | null
  missionFilter: MissionMapFilter
  placeFilter: PlaceMapFilter
  onMissionFilter: (filter: MissionMapFilter) => void
  onPlaceFilter: (filter: PlaceMapFilter) => void
  onTogglePhotos: () => void
  onFocusMission: (mission: MissionView) => void
  onFocusPlace: (place: MapPlace) => void
  onFocusPhoto: (photo: ArchiveItem) => void
  onFocusPlayer: (player: MapPlayer) => void
  onShareLocation: () => void
  geoState: GeolocationStatus
  geoMessage: string
  now: number
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-2.5 py-1 text-[9.5px] font-medium transition',
        active
          ? 'border-warmLine bg-warm text-gold'
          : 'border-line/70 bg-white/[0.02] text-muted hover:border-[#2a3648] hover:text-white',
      )}
    >
      {children}
    </button>
  )
}

function PlayerAvatar({
  player,
  isCurrent,
}: {
  player: MapPlayer
  isCurrent: boolean
}) {
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    setBroken(false)
  }, [player.avatarUrl])

  return (
    <span
      className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-[#111827] text-[11px] font-semibold text-white"
      style={{
        borderColor: isCurrent
          ? 'rgba(255, 42, 133, 0.55)'
          : 'rgba(59, 130, 246, 0.5)',
      }}
    >
      {player.avatarUrl && !broken ? (
        <img
          src={player.avatarUrl}
          alt=""
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        player.name.charAt(0).toUpperCase()
      )}
    </span>
  )
}

function MissionRow({
  mission,
  selected,
  onFocus,
}: {
  mission: MissionView
  selected: boolean
  onFocus: () => void
}) {
  const option = mapIconOption(mission.mapIcon)
  const category = mapCategoryForMission(mission)
  const location = mission.locationName.trim() || 'Punto en Cipolletti'

  return (
    <button
      type="button"
      onClick={onFocus}
      className={cn(
        'group flex w-full items-start gap-2.5 rounded-xl border px-2.5 py-2 text-left transition',
        selected
          ? 'border-gold/40 bg-gold/[0.06]'
          : 'border-transparent hover:border-line/80 hover:bg-white/[0.03]',
      )}
    >
      <img
        src={mapIconSrc(mission.mapIcon)}
        alt=""
        className="mt-0.5 h-8 w-8 shrink-0 object-contain"
        draggable={false}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[11.5px] font-semibold text-white">
            {mission.title}
          </span>
          {mission.status === 'progress' && (
            <span className="shrink-0 rounded-full border border-mint/25 bg-mint/[0.08] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-mint">
              En curso
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-[9.5px] text-muted">
          <span style={{ color: option.color }}>{category}</span>
          {' · '}
          {location}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9px] text-fog">
          <span className="inline-flex items-center gap-1">
            <Star size={9} strokeWidth={1.9} className="text-gold" />+
            {mission.points}
          </span>
          <span className="inline-flex items-center gap-1">
            <Zap size={9} strokeWidth={1.9} className="text-gold" />+
            {mission.xp} XP
          </span>
        </span>
      </span>
      <ChevronRight
        size={13}
        strokeWidth={1.8}
        className="mt-1 shrink-0 text-muted/40 transition group-hover:text-gold/80"
      />
    </button>
  )
}

function PlaceRow({
  place,
  selected,
  onFocus,
}: {
  place: MapPlace
  selected: boolean
  onFocus: () => void
}) {
  const option = mapIconOption(place.icon)

  return (
    <button
      type="button"
      onClick={onFocus}
      className={cn(
        'group flex w-full items-start gap-2.5 rounded-xl border px-2.5 py-2 text-left transition',
        selected
          ? 'border-gold/40 bg-gold/[0.06]'
          : 'border-transparent hover:border-line/80 hover:bg-white/[0.03]',
      )}
    >
      <img
        src={mapIconSrc(place.icon)}
        alt=""
        className="mt-0.5 h-8 w-8 shrink-0 object-contain"
        draggable={false}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11.5px] font-semibold text-white">
          {place.title}
        </span>
        <span className="mt-0.5 block truncate text-[9.5px] text-muted">
          <span style={{ color: option.color }}>
            {place.category === 'spot'
              ? `${option.label} · Spot`
              : mapPlaceCategoryLabel(place.category)}
          </span>
        </span>
        {place.description.trim() && (
          <span className="mt-0.5 line-clamp-1 text-[9.5px] text-fog/80">
            {place.description}
          </span>
        )}
      </span>
      <ChevronRight
        size={13}
        strokeWidth={1.8}
        className="mt-1 shrink-0 text-muted/40 transition group-hover:text-gold/80"
      />
    </button>
  )
}

function PhotoRow({
  photo,
  selected,
  onFocus,
}: {
  photo: ArchiveItem
  selected: boolean
  onFocus: () => void
}) {
  const author = getUser(photo.authorId)
  const mapIcon = defaultMapIconForCategory(photo.category)
  const mapOption = mapIconOption(mapIcon)

  return (
    <button
      type="button"
      onClick={onFocus}
      className={cn(
        'group flex w-full items-center gap-2.5 rounded-xl border px-2 py-2 text-left transition',
        selected
          ? 'bg-white/[0.035]'
          : 'border-transparent hover:border-line/80 hover:bg-white/[0.03]',
      )}
      style={
        selected
          ? {
              borderColor: `${mapOption.color}66`,
              backgroundColor: `${mapOption.color}12`,
            }
          : undefined
      }
    >
      <span
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-[#111827] text-[#ff8abc]"
        style={{
          borderColor: `${mapOption.color}80`,
          boxShadow: `0 0 0 1px ${mapOption.color}20`,
        }}
      >
        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-[6px]">
          {photo.publicUrl ? (
            <img
              src={photo.publicUrl}
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <Camera size={15} strokeWidth={1.8} />
          )}
        </span>
        <span
          className="absolute -bottom-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 bg-[#070a12]"
          style={{
            borderColor: mapOption.color,
            boxShadow: `0 0 8px ${mapOption.color}66`,
          }}
          title={photo.category}
        >
          <img
            src={mapIconSrc(mapIcon)}
            alt=""
            className="h-3 w-3 object-contain"
            draggable={false}
          />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11.5px] font-semibold text-white">
          {photo.title}
        </span>
        <span className="mt-0.5 block truncate text-[9.5px] text-muted">
          {author?.name ?? 'Alguien'} ·{' '}
          <span style={{ color: mapOption.color }}>{photo.category}</span> ·{' '}
          {formatArchiveDate(photo.createdAt)}
        </span>
        {photo.locationLabel && (
          <span className="mt-0.5 flex items-center gap-1 truncate text-[9px] text-[#ff8abc]/80">
            <MapPin size={8} strokeWidth={2} />
            {photo.locationLabel}
          </span>
        )}
      </span>
      <ChevronRight
        size={13}
        strokeWidth={1.8}
        className="shrink-0 text-muted/40 transition group-hover:text-[#ff8abc]"
      />
    </button>
  )
}

export function MapPanel({
  open,
  onClose,
  missions,
  places,
  photos,
  photosVisible,
  totalMissions,
  totalPlaces,
  players,
  currentProfileId,
  selectedKind,
  selectedId,
  selectedPhotoId,
  missionFilter,
  placeFilter,
  onMissionFilter,
  onPlaceFilter,
  onTogglePhotos,
  onFocusMission,
  onFocusPlace,
  onFocusPhoto,
  onFocusPlayer,
  onShareLocation,
  geoState,
  geoMessage,
  now,
}: MapPanelProps) {
  const orderedPlayers = players
    .slice()
    .sort((a, b) => {
      if (a.profileId === currentProfileId) return -1
      if (b.profileId === currentProfileId) return 1
      return a.name.localeCompare(b.name)
    })

  return (
    <aside
      aria-label="Panel del mapa"
      className={cn(
        'absolute bottom-4 left-4 top-4 z-[1100] w-[min(332px,calc(100%-2rem))] flex-col overflow-hidden rounded-2xl border border-line/80 bg-[#070a12]/95 shadow-[0_28px_80px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.02)_inset] backdrop-blur-xl',
        open ? 'flex' : 'hidden xl:flex',
      )}
    >
      <header className="relative shrink-0 border-b border-line/70 px-4 pb-3.5 pt-4">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent"
        />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-gold/80">
              <MapPin size={10} strokeWidth={2.1} />
              Cipolletti · Río Negro
            </p>
            <h2 className="mt-1.5 text-[18px] font-semibold tracking-[-0.02em] text-white">
              Puntos del verano
            </h2>
            <p className="mt-0.5 text-[10px] text-muted">
              Elegí un punto para volar hacia él.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel del mapa"
            className="icon-btn -mr-1 -mt-1 shrink-0 xl:hidden"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <section aria-labelledby="map-missions-heading">
          <div className="flex items-center justify-between gap-2 px-1">
            <h3
              id="map-missions-heading"
              className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-fog"
            >
              <Flag size={11} strokeWidth={2} className="text-gold" />
              Misiones
            </h3>
            <span className="text-[9.5px] tabular-nums text-muted">
              {missions.length}/{totalMissions}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            <FilterChip
              active={missionFilter === 'Todas'}
              onClick={() => onMissionFilter('Todas')}
            >
              Todas
            </FilterChip>
            {MISSION_MAP_CATEGORIES.map((category) => (
              <FilterChip
                key={category}
                active={missionFilter === category}
                onClick={() => onMissionFilter(category as MapCategory)}
              >
                {category}
              </FilterChip>
            ))}
            <FilterChip
              active={missionFilter === 'Grupales'}
              onClick={() => onMissionFilter('Grupales')}
            >
              Grupales
            </FilterChip>
            <FilterChip
              active={missionFilter === 'Personales'}
              onClick={() => onMissionFilter('Personales')}
            >
              Personales
            </FilterChip>
          </div>

          <div className="mt-2 space-y-1">
            {missions.length > 0 ? (
              missions.map((mission) => (
                <MissionRow
                  key={mission.id}
                  mission={mission}
                  selected={
                    selectedKind === 'mission' && selectedId === mission.id
                  }
                  onFocus={() => onFocusMission(mission)}
                />
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line/70 px-3 py-4 text-center text-[10px] leading-relaxed text-muted">
                {totalMissions === 0
                  ? 'Todavía no hay misiones con ubicación.'
                  : 'No hay misiones para este filtro.'}
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="map-places-heading"
          className="mt-5 border-t border-line/60 pt-4"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h3
              id="map-places-heading"
              className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-fog"
            >
              <MapPin size={11} strokeWidth={2} className="text-gold" />
              Lugares fijos
            </h3>
            <span className="text-[9.5px] tabular-nums text-muted">
              {places.length}/{totalPlaces}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            <FilterChip
              active={placeFilter === 'Todos'}
              onClick={() => onPlaceFilter('Todos')}
            >
              Todos
            </FilterChip>
            {MAP_PLACE_CATEGORIES.map((category) => (
              <FilterChip
                key={category.value}
                active={placeFilter === category.value}
                onClick={() =>
                  onPlaceFilter(category.value as MapPlaceCategory)
                }
              >
                {category.plural}
              </FilterChip>
            ))}
          </div>

          <div className="mt-2 space-y-1">
            {places.length > 0 ? (
              places.map((place) => (
                <PlaceRow
                  key={place.id}
                  place={place}
                  selected={selectedKind === 'place' && selectedId === place.id}
                  onFocus={() => onFocusPlace(place)}
                />
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line/70 px-3 py-4 text-center text-[10px] leading-relaxed text-muted">
                {totalPlaces === 0
                  ? 'Añadí casas y spots para verlos acá.'
                  : 'No hay lugares para este filtro.'}
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="map-photos-heading"
          className="mt-5 border-t border-line/60 pt-4"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h3
              id="map-photos-heading"
              className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-fog"
            >
              <Camera size={11} strokeWidth={2} className="text-[#ff8abc]" />
              Fotos / Recuerdos
            </h3>
            <button
              type="button"
              aria-pressed={photosVisible}
              onClick={onTogglePhotos}
              title={
                photosVisible
                  ? 'Ocultar las fotos del mapa'
                  : 'Mostrar las fotos en el mapa'
              }
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.1em] transition',
                photosVisible
                  ? 'border-[#ff2a85]/35 bg-[#ff2a85]/10 text-[#ff8abc]'
                  : 'border-line/70 bg-white/[0.02] text-muted hover:border-[#2a3648] hover:text-white',
              )}
            >
              {photosVisible ? (
                <Eye size={10} strokeWidth={2} />
              ) : (
                <EyeOff size={10} strokeWidth={2} />
              )}
              {photosVisible ? 'En mapa' : 'Ocultas'}
            </button>
          </div>

          <div className="mt-2 space-y-0.5">
            {photos.length > 0 ? (
              photos.map((photo) => (
                <PhotoRow
                  key={photo.id}
                  photo={photo}
                  selected={selectedPhotoId === photo.id}
                  onFocus={() => onFocusPhoto(photo)}
                />
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line/70 px-3 py-4 text-center text-[10px] leading-relaxed text-muted">
                Subí una foto desde el mapa o el Archivo para verla acá.
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="map-radar-heading"
          className="mt-5 border-t border-line/60 pt-4"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h3
              id="map-radar-heading"
              className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-fog"
            >
              <Radio size={11} strokeWidth={2} className="text-gold" />
              Radar del grupo
            </h3>
            <span className="inline-flex items-center gap-1 text-[8.5px] font-medium uppercase tracking-[0.12em] text-mint">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" />
              En vivo
            </span>
          </div>

          <div className="mt-2 space-y-0.5">
            {orderedPlayers.map((player) => {
              const isCurrent = player.profileId === currentProfileId
              const hasLocation = player.lat !== null && player.lng !== null
              const relative = player.lastSeenAt
                ? formatActivityRelativeTime(player.lastSeenAt, now)
                : hasLocation
                  ? 'sin señal'
                  : 'sin ubicación'

              return (
                <button
                  key={player.profileId}
                  type="button"
                  disabled={!hasLocation}
                  onClick={() => onFocusPlayer(player)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl border border-transparent px-2 py-2 text-left transition',
                    hasLocation
                      ? 'hover:border-line/80 hover:bg-white/[0.03]'
                      : 'cursor-default opacity-55',
                  )}
                >
                  <PlayerAvatar player={player} isCurrent={isCurrent} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[11px] font-semibold text-white">
                        {isCurrent ? 'Vos' : player.name}
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-[#ff2a85]/15 px-1.5 py-0.5 text-[7.5px] font-semibold uppercase tracking-[0.1em] text-[#ff8abc]">
                          Principal
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[9px] text-muted">
                      {relative}
                    </span>
                  </span>
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: isCurrent ? '#ff2a85' : '#3b82f6',
                      boxShadow: `0 0 8px ${isCurrent ? '#ff2a85' : '#3b82f6'}`,
                    }}
                  />
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={onShareLocation}
            disabled={geoState === 'locating'}
            className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-gold/35 bg-gold/[0.08] px-3 text-[11px] font-semibold text-gold transition hover:border-gold/55 hover:bg-gold/[0.14] disabled:cursor-wait disabled:opacity-60"
          >
            {geoState === 'locating' ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <LocateFixed size={13} strokeWidth={2} />
            )}
            {geoState === 'watching'
              ? 'Actualizar mi ubicación'
              : 'Compartir mi ubicación'}
          </button>
          <p
            className={cn(
              'mt-2 px-1 text-[9.5px] leading-relaxed',
              geoState === 'error' ? 'text-[#e2a297]' : 'text-muted',
            )}
          >
            {geoMessage}
          </p>
        </section>
      </div>
    </aside>
  )
}
