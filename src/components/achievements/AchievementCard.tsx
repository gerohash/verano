import {
  Award,
  CheckCircle2,
  Crown,
  EyeOff,
  Lock,
  Star,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { Achievement, AchievementType } from '../../data/achievements'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/cn'
import { AdminOnly } from '../AdminOnly'
import { AchievementEmblem } from './AchievementEmblem'
import { AchievementMenu } from './AchievementMenu'

const SECRET_HEX = 'polygon(50% 2%, 94% 26%, 94% 74%, 50% 98%, 6% 74%, 6% 26%)'

const TYPE_STYLES: Record<
  AchievementType,
  { className: string; icon: LucideIcon }
> = {
  Normal: { className: 'border-line bg-[#131a28] text-fog', icon: Award },
  Oro: {
    className: 'border-[#5a4a20] bg-[#2a2412] text-gold',
    icon: Crown,
  },
  Secreto: {
    className: 'border-[#3b3355] bg-[#1b1730] text-[#c5b8f0]',
    icon: EyeOff,
  },
}

interface AchievementCardProps {
  achievement: Achievement
  earned: boolean
  onAward: (achievement: Achievement) => void
  onEdit: (achievement: Achievement) => void
  onDelete: (achievement: Achievement) => void
}

/** Insignia misteriosa para logros secretos todavía bloqueados. */
function SecretAchievementEmblem() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-[94px] w-[82px] shrink-0 items-center justify-center transition duration-300 group-hover:-translate-y-0.5"
    >
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(160deg, #4b3f6b, #1b1730)',
          clipPath: SECRET_HEX,
        }}
      />
      <div
        className="absolute inset-[2px]"
        style={{
          background: 'linear-gradient(180deg, #171125 0%, #080610 100%)',
          clipPath: SECRET_HEX,
        }}
      />
      <div
        className="absolute inset-[2px] opacity-40"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(197,184,240,0.42), transparent 62%)',
          clipPath: SECRET_HEX,
        }}
      />
      <span className="relative z-10 select-none font-display text-[44px] font-semibold leading-none text-[#c5b8f0] drop-shadow-[0_0_16px_rgba(197,184,240,0.45)]">
        ?
      </span>
    </div>
  )
}

export function AchievementCard({
  achievement,
  earned,
  onAward,
  onEdit,
  onDelete,
}: AchievementCardProps) {
  const { isAdmin } = useAuth()
  const type = TYPE_STYLES[achievement.type]
  const TypeIcon = type.icon
  const isHidden = achievement.isSecret && !earned && !isAdmin

  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-2xl border p-5 text-center transition duration-200 sm:p-6',
        earned
          ? 'border-line bg-panel shadow-card hover:border-warmLine/60'
          : 'border-line/60 bg-[#0d121c]',
      )}
    >
      {earned && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          <div
            className="absolute -right-16 -top-20 h-44 w-44 rounded-full opacity-[0.08] blur-3xl"
            style={{ background: achievement.color }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.012),transparent_45%)]" />
        </div>
      )}

      {/* z-30: el menú ⋮ debe quedar por encima del contenido de la tarjeta (z-10). */}
      <div className="relative z-30 flex w-full items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9.5px] font-medium',
              earned
                ? type.className
                : 'border-line bg-[#161d2a] text-muted/70',
            )}
          >
            <TypeIcon size={10} strokeWidth={2} />
            {achievement.type}
          </span>

          {isAdmin && achievement.isSecret && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#3b3355] bg-[#1b1730] px-2 py-1 text-[9px] font-medium text-[#c5b8f0]">
              <Lock size={9} strokeWidth={2.2} />
              Oculto
            </span>
          )}
        </div>

        <AdminOnly>
          <AchievementMenu
            achievement={achievement}
            onAward={onAward}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </AdminOnly>
      </div>

      <div className="relative z-10 mt-4 flex flex-col items-center">
        {isHidden ? (
          <SecretAchievementEmblem />
        ) : (
          <AchievementEmblem
            achievement={achievement}
            earned={earned}
            size="lg"
            className="transition duration-300 group-hover:-translate-y-0.5"
          />
        )}

        <h3
          className={cn(
            'mt-4 line-clamp-2 text-[15.5px] font-semibold leading-snug tracking-[-0.01em]',
            earned ? 'text-white' : 'text-muted/75',
          )}
        >
          {isHidden ? '...' : achievement.title}
        </h3>
        <p
          className={cn(
            'mt-1.5 line-clamp-2 min-h-[30px] max-w-[28ch] text-[10.5px] leading-relaxed',
            earned ? 'text-muted' : 'text-muted/55',
          )}
        >
          {isHidden
            ? '¿Qué habrá que hacer para descubrirlo?'
            : achievement.description}
        </p>

        <span
          className={cn(
            'mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9.5px] font-medium',
            earned
              ? 'border-[#244134] bg-[#14241d] text-mint'
              : 'border-line bg-[#161d2a] text-muted/70',
          )}
        >
          {earned ? (
            <CheckCircle2 size={10} strokeWidth={2.2} />
          ) : (
            <Lock size={9} strokeWidth={2.2} />
          )}
          {earned ? 'Conseguido' : 'Bloqueado'}
        </span>
      </div>

      <div
        className={cn(
          'relative z-10 mt-auto flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-line/70 pt-4',
          !earned && 'border-line/40',
        )}
      >
        <span
          className={cn(
            'flex items-center gap-1.5 text-[10.5px]',
            earned ? 'text-fog' : 'text-muted/55',
          )}
        >
          <Zap
            size={11}
            strokeWidth={1.8}
            className={earned ? 'text-gold' : 'text-muted/40'}
          />
          +{achievement.xp} XP
        </span>
        <span
          className={cn(
            'flex items-center gap-1.5 text-[10.5px]',
            earned ? 'text-fog' : 'text-muted/55',
          )}
        >
          <Star
            size={11}
            strokeWidth={1.8}
            className={earned ? 'text-gold' : 'text-muted/40'}
          />
          +{achievement.points} puntos
        </span>
      </div>
    </article>
  )
}
