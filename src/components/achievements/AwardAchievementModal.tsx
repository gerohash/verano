import { useEffect, useState } from 'react'
import { CheckCircle2, Star, UserPlus, Zap } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import type { Achievement } from '../../data/achievements'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { ModalShell } from '../ui/ModalShell'
import { AchievementEmblem } from './AchievementEmblem'

interface AwardAchievementModalProps {
  achievement: Achievement | null
  onClose: () => void
  onAward: (userId: string) => void
}

/** Gero elige a quién asignarle un logro desde el menú de administración. */
export function AwardAchievementModal({
  achievement,
  onClose,
  onAward,
}: AwardAchievementModalProps) {
  const { users } = useAuth()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    if (!achievement) {
      setSelectedId(null)
      return
    }

    const firstAvailable = users.find(
      (user) => !achievement.earnedBy.includes(user.id),
    )
    setSelectedId(firstAvailable?.id ?? null)
  }, [achievement, users])

  const selectedUser = users.find((user) => user.id === selectedId)
  const alreadyEarned = Boolean(
    achievement && selectedUser && achievement.earnedBy.includes(selectedUser.id),
  )
  const canAssign = Boolean(achievement && selectedId && !alreadyEarned)

  return (
    <ModalShell
      open={Boolean(achievement)}
      onClose={onClose}
      labelledBy="award-achievement-title"
      className="max-w-[520px]"
    >
      {achievement && (
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <AchievementEmblem achievement={achievement} earned size="md" />
            <div className="min-w-0 flex-1">
              <p className="eyebrow flex items-center gap-1.5 text-gold/80">
                <UserPlus size={12} strokeWidth={1.9} />
                Asignación de admin
              </p>
              <h2
                id="award-achievement-title"
                className="mt-1.5 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-white"
              >
                Asignar logro
              </h2>
              <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted">
                “{achievement.title}”
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-line/70 bg-[#0b101b]/70 px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] text-fog">
              <Zap size={12} strokeWidth={1.8} className="text-gold" />
              +{achievement.xp} XP
            </span>
            <span className="text-muted/40">·</span>
            <span className="flex items-center gap-1.5 text-[11px] text-fog">
              <Star size={12} strokeWidth={1.8} className="text-gold" />
              +{achievement.points} puntos
            </span>
          </div>

          <div className="mt-5">
            <p className="eyebrow">Elegí al integrante</p>
            <div className="mt-2 space-y-1.5">
              {users.map((user) => {
                const earned = achievement.earnedBy.includes(user.id)
                const selected = user.id === selectedId

                return (
                  <button
                    key={user.id}
                    type="button"
                    disabled={earned}
                    aria-pressed={selected}
                    onClick={() => setSelectedId(user.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40',
                      earned
                        ? 'cursor-not-allowed border-line/50 bg-[#0b101b]/50 opacity-60'
                        : selected
                          ? 'border-warmLine bg-warm shadow-[0_0_0_1px_rgba(229,193,88,0.16)]'
                          : 'border-transparent bg-white/[0.02] hover:border-line hover:bg-white/[0.04]',
                    )}
                  >
                    <Avatar user={user} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-white">
                        {user.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        Nivel {user.level} · {user.levelName}
                      </p>
                    </div>
                    {earned ? (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-mint">
                        <CheckCircle2 size={11} strokeWidth={2} />
                        Ya conseguido
                      </span>
                    ) : (
                      <span
                        className={cn(
                          'h-4 w-4 rounded-full border transition',
                          selected
                            ? 'border-gold bg-gold shadow-[inset_0_0_0_3px_#272318]'
                            : 'border-line bg-[#0b101b]',
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
            El logro va a quedar marcado como conseguido, sus puntos y XP se sumarán al
            integrante y va a aparecer en su perfil.
          </p>

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!canAssign}
              onClick={() => {
                if (!canAssign || !selectedId) return
                onAward(selectedId)
              }}
              className="btn-gold h-10 px-4 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <UserPlus size={14} strokeWidth={2} />
              Asignar logro
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  )
}
