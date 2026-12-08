import {
  BadgeCheck,
  CheckCircle2,
  Flag,
  Loader2,
  Lock,
  Play,
  ShieldCheck,
  Star,
  Swords,
  UserRound,
  UsersRound,
  Zap,
} from 'lucide-react'
import {
  getMissionAssignedMembers,
  isMissionAssignedToUser,
  isMissionForEveryone,
  resolveMissionForUser,
  type MissionView,
} from '../../data/missions'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/cn'
import { AdminOnly } from '../AdminOnly'
import { Avatar } from '../ui/Avatar'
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
  onApprove: (mission: MissionView, completerProfileId: string) => void
  finishing: boolean
  approvingKey: string | null
}

export function MissionCard({
  mission,
  onEdit,
  onDelete,
  onStart,
  onFinish,
  onApprove,
  finishing,
  approvingKey,
}: MissionCardProps) {
  const { user, users } = useAuth()
  const currentProfileId = user?.profileId ?? null
  const isAssignedToMe = isMissionAssignedToUser(mission, user?.id, users)
  const isForeignPersonal = Boolean(mission.assignedTo) && !isAssignedToMe
  const assignedMembers = getMissionAssignedMembers(mission, users)
  const forEveryone = isMissionForEveryone(mission, users)
  const assignedNames = assignedMembers.map((member) => member.name).join(' + ')
  const displayMission = isForeignPersonal
    ? resolveMissionForUser(mission, mission.assignedToSlug)
    : mission
  const displayStatus = displayMission.status
  const pendingForOthers = mission.pendingValidations.filter(
    (validation) => validation.profileId !== currentProfileId,
  )
  const assignedName = mission.assignedToName ?? 'otro integrante'
  const percent = displayMission.progress
    ? Math.round((displayMission.progress.current / displayMission.progress.total) * 100)
    : 0

  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-2xl border bg-panel shadow-card transition duration-200',
        displayStatus === 'done'
          ? 'border-[#2a4030]/80 bg-[#0f1714]'
          : displayStatus === 'pending'
            ? 'border-[#4a3b1f]/90 bg-[#15130d]'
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
          {!isAssignedToMe ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-[#161d2a] px-2.5 py-1 text-[10.5px] font-medium text-fog">
              <Lock size={10} strokeWidth={2} />
              {isForeignPersonal ? 'Exclusiva' : 'No asignada a mí'}
            </span>
          ) : (
            <StatusPill status={displayStatus} />
          )}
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
            {mission.isDuo ? (
              <Swords size={10} strokeWidth={1.9} />
            ) : mission.assignedTo ? (
              <UserRound size={10} strokeWidth={1.9} />
            ) : mission.isGroup ? (
              <UsersRound size={10} strokeWidth={1.9} />
            ) : (
              <UserRound size={10} strokeWidth={1.9} />
            )}
            {mission.isDuo
              ? 'Dupla 2v2'
              : mission.assignedTo
                ? `Para ${assignedName}`
                : mission.isGroup
                  ? 'Grupal'
                  : forEveryone
                    ? 'Individual'
                    : `${assignedMembers.length} asignados`}
          </span>
        </div>

        <h3 className="mt-3 line-clamp-2 text-[19px] font-semibold leading-[1.25] tracking-[-0.015em] text-white">
          {mission.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
          {mission.description}
        </p>

        {!forEveryone && assignedMembers.length > 0 && (
          <div className="mt-3 flex min-w-0 items-center gap-2 rounded-lg border border-line/70 bg-white/[0.015] px-2.5 py-2">
            <span className="shrink-0 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              Asignada a
            </span>
            <span className="flex shrink-0 items-center -space-x-1.5">
              {assignedMembers.map((member) => (
                <Avatar
                  key={member.id}
                  user={member}
                  size="xs"
                  className="ring-2 ring-panel"
                />
              ))}
            </span>
            <span className="min-w-0 truncate text-[10.5px] text-fog">
              {assignedNames}
            </span>
          </div>
        )}

        {mission.requiresValidation && (
          <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-gold/15 bg-gold/[0.04] px-2 py-1 text-[9px] font-medium text-gold/80">
            <ShieldCheck size={10} strokeWidth={1.9} />
            Requiere validación
          </p>
        )}

        <div className="mt-4 flex min-h-[42px] flex-col justify-end">
          {displayStatus === 'progress' ? (
            displayMission.progress ? (
              <>
                <div className="flex items-center justify-between gap-3 text-[10.5px]">
                  <span className="truncate text-muted">
                    {displayMission.progress.label ??
                      `${displayMission.progress.current} de ${displayMission.progress.total} completados`}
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
          ) : displayStatus === 'pending' ? (
            <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-gold">
              <ShieldCheck size={12} strokeWidth={1.9} />
              Pendiente de validación
            </div>
          ) : displayStatus === 'done' ? (
            <div className="flex items-center gap-1.5 text-[10.5px] text-muted">
              <CheckCircle2 size={12} strokeWidth={1.8} className="text-mint/80" />
              Completada el {displayMission.completedOn ?? 'verano'}
            </div>
          ) : isForeignPersonal ? (
            <div className="text-[10.5px] text-muted">
              Disponible para {assignedName}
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

        {pendingForOthers.length > 0 && (
          <div className="mt-3 rounded-lg border border-[#4a3b1f] bg-[#1a160d]/80 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-gold/80">
              <ShieldCheck size={11} strokeWidth={1.9} />
              Validación pendiente
            </p>
            <div className="mt-2 space-y-2">
              {pendingForOthers.map((validation) => {
                const key = `${mission.id}:${validation.profileId}`
                const isApproving = approvingKey === key
                return (
                  <div
                    key={validation.profileId}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="min-w-0 truncate text-[10.5px] text-fog">
                      {validation.name} espera aprobación
                    </span>
                    <button
                      type="button"
                      onClick={() => onApprove(mission, validation.profileId)}
                      disabled={Boolean(approvingKey)}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-gold/30 bg-gold/[0.08] px-2 text-[9.5px] font-semibold text-gold transition hover:border-gold/50 hover:bg-gold/[0.14] disabled:cursor-wait disabled:opacity-60"
                    >
                      {isApproving ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <BadgeCheck size={11} strokeWidth={2} />
                      )}
                      {isApproving ? 'Aprobando…' : 'Aprobar'}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {displayStatus === 'available' && isAssignedToMe && (
          <button
            type="button"
            onClick={() => onStart(mission)}
            className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-gold/40 bg-gold/[0.08] text-[12px] font-semibold text-gold transition hover:border-gold/60 hover:bg-gold/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            <Play size={13} strokeWidth={2.2} fill="currentColor" />
            Empezarla
          </button>
        )}

        {(displayStatus === 'available' || displayStatus === 'progress') &&
          !isAssignedToMe && (
            <div className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line/70 bg-white/[0.015] text-[11px] font-medium text-muted">
              <Lock size={12} strokeWidth={1.9} />
              {mission.assignedTo
                ? `Exclusiva de ${assignedName}`
                : `Asignada a ${assignedNames || 'otros integrantes'}`}
            </div>
          )}

        {displayStatus === 'progress' && isAssignedToMe && (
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

        {displayStatus === 'pending' && isAssignedToMe && (
          <div className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#4a3b1f] bg-[#1a160d] text-[11px] font-medium text-gold/90">
            <ShieldCheck size={13} strokeWidth={1.9} />
            Esperando aprobación
          </div>
        )}
      </div>
    </article>
  )
}
