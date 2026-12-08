import {
  Flag,
  Loader2,
  MapPin,
  Pencil,
  Play,
  Star,
  Swords,
  UsersRound,
  UserRound,
  X,
  Zap,
} from 'lucide-react'
import {
  mapCategoryForMission,
  mapIconOption,
  mapIconSrc,
  mapPlaceCategoryLabel,
  type MapPlace,
} from '../../data/map'
import type { MissionView } from '../../data/missions'
import { cn } from '../../lib/cn'

interface MapDetailCardProps {
  mission: MissionView | null
  place: MapPlace | null
  onClose: () => void
  onStart: (mission: MissionView) => void
  onFinish: (mission: MissionView) => void
  onEdit: (mission: MissionView) => void
  busy: boolean
  isAdmin: boolean
}

export function MapDetailCard({
  mission,
  place,
  onClose,
  onStart,
  onFinish,
  onEdit,
  busy,
  isAdmin,
}: MapDetailCardProps) {
  if (!mission && !place) return null

  const icon = mission?.mapIcon ?? place?.icon ?? '2.png'
  const option = mapIconOption(icon)
  const title = mission?.title ?? place?.title ?? ''
  const description = mission?.description ?? place?.description ?? ''
  const category = mission
    ? mapCategoryForMission(mission)
    : place
      ? place.category === 'spot'
        ? `${option.label} · Spot`
        : mapPlaceCategoryLabel(place.category)
      : ''
  const locationName = mission?.locationName ?? ''

  return (
    <section
      aria-label={`Detalle de ${title}`}
      className="absolute bottom-3 left-3 right-3 z-[1200] overflow-hidden rounded-2xl border border-line/90 bg-[#080b14]/95 shadow-[0_30px_90px_-28px_rgba(0,0,0,0.98),0_0_0_1px_rgba(255,255,255,0.025)_inset] backdrop-blur-xl sm:bottom-auto sm:left-auto sm:right-4 sm:top-4 sm:w-[352px]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px opacity-80"
        style={{
          background: `linear-gradient(90deg, transparent, ${option.color}, transparent)`,
        }}
      />

      <div className="flex items-start gap-3 p-4">
        <span
          className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border bg-[#0b101b]"
          style={{
            borderColor: `${option.color}55`,
            boxShadow: `0 0 28px -14px ${option.color}`,
          }}
        >
          <img
            src={mapIconSrc(icon)}
            alt=""
            className="h-9 w-9 object-contain"
            draggable={false}
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              className="truncate text-[9px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: option.color }}
            >
              {category}
            </p>
            {mission && (
              <span className="shrink-0 rounded-full border border-line/80 bg-white/[0.03] px-1.5 py-0.5 text-[8px] font-medium normal-case tracking-normal text-fog">
                {mission.isDuo ? (
                  <Swords className="mr-1 inline" size={8} />
                ) : mission.assignedTo ? (
                  <UserRound className="mr-1 inline" size={8} />
                ) : mission.isGroup ? (
                  <UsersRound className="mr-1 inline" size={8} />
                ) : null}
                {mission.isDuo
                  ? 'Dupla 2v2'
                  : mission.assignedTo
                    ? 'Personal'
                    : mission.isGroup
                      ? 'Grupal'
                      : 'Individual'}
              </span>
            )}
          </div>

          <h3 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-[1.22] tracking-[-0.02em] text-white">
            {title}
          </h3>
          {locationName && (
            <p className="mt-1 flex items-center gap-1 truncate text-[9.5px] text-muted">
              <MapPin size={9} strokeWidth={2} />
              {locationName}
            </p>
          )}
        </div>

        <div className="-mr-1 -mt-1 flex shrink-0 items-center gap-1">
          {mission && isAdmin && (
            <button
              type="button"
              onClick={() => onEdit(mission)}
              aria-label={`Editar ${mission.title}`}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-white/[0.05] hover:text-white"
            >
              <Pencil size={13} strokeWidth={1.8} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-white/[0.05] hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="px-4 pb-4">
        <p className="line-clamp-3 text-[11px] leading-relaxed text-muted">
          {description}
        </p>

        {mission ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/20 bg-gold/[0.06] px-2 py-1 text-[9.5px] font-semibold text-gold-soft">
                <Star size={9} strokeWidth={2} />
                +{mission.points} puntos
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/20 bg-gold/[0.06] px-2 py-1 text-[9.5px] font-semibold text-gold-soft">
                <Zap size={9} strokeWidth={2} />
                +{mission.xp} XP
              </span>
              {mission.status === 'progress' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-mint/25 bg-mint/[0.08] px-2 py-1 text-[9.5px] font-semibold text-mint">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" />
                  En proceso
                </span>
              )}
            </div>

            {mission.status === 'available' && (
              <button
                type="button"
                onClick={() => onStart(mission)}
                disabled={busy}
                className="btn-gold mt-3 h-10 w-full disabled:cursor-wait"
              >
                {busy ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Play size={13} strokeWidth={2.2} fill="currentColor" />
                )}
                {busy ? 'Iniciando…' : 'Empezar misión'}
              </button>
            )}

            {mission.status === 'progress' && (
              <button
                type="button"
                onClick={() => onFinish(mission)}
                disabled={busy}
                className={cn('btn-gold mt-3 h-10 w-full disabled:cursor-wait')}
              >
                {busy ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Flag size={13} strokeWidth={2.2} />
                )}
                {busy ? 'Finalizando…' : 'Finalizar misión'}
              </button>
            )}
          </>
        ) : (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-line/70 bg-white/[0.02] px-2.5 py-2 text-[9.5px] text-muted">
            <MapPin size={11} strokeWidth={1.9} className="text-gold/80" />
            Lugar fijo · siempre visible en el mapa
          </div>
        )}
      </div>
    </section>
  )
}
