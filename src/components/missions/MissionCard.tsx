import {
  CheckCircle2,
  Flag,
  Loader2,
  Play,
  Star,
  UserRound,
  UsersRound,
  Zap,
} from 'lucide-react'
import type { MissionView } from '../../data/missions'
import { cn } from '../../lib/cn'
import { AdminOnly } from '../AdminOnly'
import { ProgressBar } from '../ui/ProgressBar'
import { StatusPill } from '../ui/StatusPill'
import { MissionCover } from './MissionCover'
import { MissionGlyph } from './MissionGlyph'
import { MissionMenu } from './MissionMenu'

interface MissionCardProps {
  mission: MissionView
  onEdit: (mission: MissionView) => void
  onDelete: (mission: MissionView) => void
  onStart: (mission: MissionView) => void
  onFinish: (mission: MissionView) => void
  finishing: boolean
}

export function MissionCard({
  mission,
  onEdit,
  onDelete,
  onStart,
  onFinish,
  finishing,
}: MissionCardProps) {
  const percent = mission.progress
    ? Math.round((mission.progress.current / mission.progress.total) * 100)
    : 0

  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-2xl border bg-panel shadow-card transition duration-200',
        mission.status === 'done'
          ? 'border-[#2a4030]/80 bg-[#0f1714]'
          : 'border-line hover:border-[#2c3a4f]',
      )}
    >
      {/* Portada / placeholder oscuro */}
      <div className="relative h-[96px] rounded-t-2xl">
        <div className="absolute inset-0 overflow-hidden rounded-t-2xl">
          <MissionCover mission={mission} />
        </div>

        <span className="absolute left-4 top-5 flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0b0f19]/75 text-fog shadow-lg backdrop-blur-sm">
          <MissionGlyph icon={mission.icon} />
        </span>

        <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
          <StatusPill status={mission.status} />
          <AdminOnly>
            <MissionMenu mission={mission} onEdit={onEdit} onDelete={onDelete} />
          </AdminOnly>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 pt-4">
        <div className="flex items-center gap-1.5 text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted">
          <span>{mission.category}</span>
          <span className="text-white/20">·</span>
          <span>{mission.type}</span>

          <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-line/80 bg-white/[0.02] px-2 py-0.5 text-[9px] font-medium normal-case tracking-normal text-fog">
            {mission.isGroup ? (
              <UsersRound size={10} strokeWidth={1.9} />
            ) : (
              <UserRound size={10} strokeWidth={1.9} />
            )}
            {mission.isGroup ? 'Grupal' : 'Individual'}
          </span>
        </div>

        <h3 className="mt-3 line-clamp-2 text-[19px] font-semibold leading-[1.25] tracking-[-0.015em] text-white">
          {mission.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
          {mission.description}
        </p>

        <div className="mt-4 flex min-h-[42px] flex-col justify-end">
          {mission.status === 'progress' ? (
            mission.progress ? (
              <>
                <div className="flex items-center justify-between gap-3 text-[10.5px]">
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
              </>
            ) : (
              <div className="flex items-center gap-1.5 text-[10.5px] text-mint">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" />
                En proceso · ¡A por ello!
              </div>
            )
          ) : mission.status === 'done' ? (
            <div className="flex items-center gap-1.5 text-[10.5px] text-muted">
              <CheckCircle2 size={12} strokeWidth={1.8} className="text-mint/80" />
              Completada el {mission.completedOn ?? 'verano'}
            </div>
          ) : (
            <div className="text-[10.5px] text-muted">
              {mission.meta ?? 'Disponible todo el verano'}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line/70 pt-4">
          <span className="flex items-center gap-1.5 text-[11px] text-fog">
            <Star size={12} strokeWidth={1.8} className="text-gold" />+{mission.points} puntos
          </span>
          <span className="flex items-center gap-1.5 text-[11px] text-fog">
            <Zap size={12} strokeWidth={1.8} className="text-gold" />+{mission.xp} XP
          </span>
        </div>

        {mission.status === 'available' && (
          <button
            type="button"
            onClick={() => onStart(mission)}
            className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-gold/40 bg-gold/[0.08] text-[12px] font-semibold text-gold transition hover:border-gold/60 hover:bg-gold/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            <Play size={13} strokeWidth={2.2} fill="currentColor" />
            Empezarla
          </button>
        )}

        {mission.status === 'progress' && (
          <button
            type="button"
            onClick={() => onFinish(mission)}
            disabled={finishing}
            aria-busy={finishing}
            className="btn-gold mt-3 h-10 w-full disabled:cursor-wait"
          >
            {finishing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Flag size={13} strokeWidth={2.2} />
            )}
            {finishing ? 'Finalizando…' : 'Finalizar misión'}
          </button>
        )}
      </div>
    </article>
  )
}
