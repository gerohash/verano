import { Link } from 'react-router-dom'
import { ArrowUpRight, Star, Zap } from 'lucide-react'
import { isMissionAssignedToUser } from '../../data/missions'
import { useAuth } from '../../context/AuthContext'
import { useMissions } from '../../context/MissionsContext'
import { MissionGlyph } from '../missions/MissionGlyph'
import { ProgressBar } from '../ui/ProgressBar'
import { StatusPill } from '../ui/StatusPill'

export function ActiveMissionCard() {
  const { user, users } = useAuth()
  const { missions } = useMissions()
  const eligibleMissions = missions.filter((item) =>
    isMissionAssignedToUser(item, user?.id, users),
  )
  const mission =
    eligibleMissions.find((item) => item.status === 'progress') ??
    eligibleMissions.find((item) => item.status === 'available')

  if (!mission) {
    return (
      <div className="card p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">Tu misión activa</p>
          <StatusPill status="available" />
        </div>
        <p className="mt-5 text-[17px] font-semibold text-white">No hay misiones activas.</p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          La temporada está esperando su próximo reto.
        </p>
        <Link
          to="/misiones"
          className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-white/90 transition hover:text-gold"
        >
          Explorar misiones
          <ArrowUpRight size={13} strokeWidth={1.9} />
        </Link>
      </div>
    )
  }

  const percent = mission.progress
    ? Math.round((mission.progress.current / mission.progress.total) * 100)
    : 0

  return (
    <Link
      to="/misiones"
      aria-label={`Ver misión: ${mission.title}`}
      className="card group block p-6 transition duration-200 hover:border-warmLine/70 sm:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">Tu misión activa</p>
        <StatusPill status={mission.status} />
      </div>

      <div className="mt-5 flex items-start gap-4">
        <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl border border-line bg-[#18202e] text-fog">
          <MissionGlyph icon={mission.icon} size={23} />
        </span>
        <div className="min-w-0 pt-0.5">
          <h3 className="text-[21px] font-semibold tracking-[-0.015em] text-white sm:text-[22px]">
            {mission.title}
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">{mission.description}</p>
        </div>
      </div>

      {mission.status === 'progress' ? (
        mission.progress ? (
          <div className="mt-6">
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="truncate text-muted">
                {mission.progress.label ??
                  `${mission.progress.current} de ${mission.progress.total} completados`}
              </span>
              <span className="shrink-0 font-medium text-fog">{percent}%</span>
            </div>
            <ProgressBar
              value={percent}
              tone="mint"
              className="mt-2"
              label={`Progreso de ${mission.title}`}
            />
          </div>
        ) : (
          <div className="mt-6 flex items-center justify-between gap-3 text-[11px]">
            <span className="text-muted">La aventura ya está en marcha.</span>
            <span className="font-medium text-mint">En proceso</span>
          </div>
        )
      ) : (
        <div className="mt-6 flex items-center justify-between gap-3 text-[11px]">
          <span className="text-muted">{mission.meta ?? 'Disponible todo el verano'}</span>
          <span className="font-medium text-fog">Sin empezar</span>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line/80 pt-4">
        <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-muted">
          Recompensas
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] text-fog">
          <Star size={12} strokeWidth={1.8} className="text-gold" />+{mission.points} puntos
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] text-fog">
          <Zap size={12} strokeWidth={1.8} className="text-gold" />+{mission.xp} XP
        </span>

        <span className="ml-auto flex items-center gap-1.5 text-[11.5px] font-medium text-white/90 transition group-hover:text-gold">
          Ver misión
          <ArrowUpRight size={13} strokeWidth={1.9} />
        </span>
      </div>
    </Link>
  )
}
