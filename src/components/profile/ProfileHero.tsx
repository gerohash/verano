import { Medal, ShieldCheck, Star, Trophy } from 'lucide-react'
import type { User } from '../../data/users'
import { Avatar } from '../ui/Avatar'
import { ProgressBar } from '../ui/ProgressBar'

interface ProfileHeroProps {
  user: User
  earnedCount: number
  rankPosition: number
}

function HeroStat({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Star
  value: string
  label: string
}) {
  return (
    <div className="rounded-xl border border-line/70 bg-[#0b101b]/70 px-3 py-3.5 text-center sm:px-4">
      <Icon size={14} strokeWidth={1.8} className="mx-auto text-gold" />
      <p className="mt-2 text-[19px] font-semibold leading-none text-white">{value}</p>
      <p className="mt-1.5 text-[8.5px] uppercase tracking-[0.14em] text-muted">{label}</p>
    </div>
  )
}

export function ProfileHero({ user, earnedCount, rankPosition }: ProfileHeroProps) {
  const isMaxLevel = user.xpToNext === 0
  const xpPercent = isMaxLevel
    ? 100
    : Math.min(100, Math.round((user.xp / user.xpToNext) * 100))

  return (
    <section className="card relative overflow-hidden p-6 sm:p-8" aria-label="Resumen del perfil">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-gold/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.018),transparent_45%)]"
      />

      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar user={user} size="2xl" />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow text-gold/80">Tu perfil de temporada</span>
              {user.role === 'admin' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-warmLine bg-warm px-2 py-0.5 text-[8.5px] font-semibold tracking-[0.08em] text-gold">
                  <ShieldCheck size={9} strokeWidth={2} />
                  ADMIN
                </span>
              )}
            </div>

            <h2 className="mt-2 text-[30px] font-semibold tracking-[-0.03em] text-white sm:text-[34px]">
              {user.name}
            </h2>
            <p className="mt-1 text-[12px] text-muted">
              Nivel {user.level} · {user.levelName}
            </p>

            <div className="mt-4 max-w-[320px]">
              <div className="flex items-center justify-between gap-3 text-[10.5px]">
                <span className="text-muted">
                  {isMaxLevel ? 'Nivel máximo alcanzado' : `Camino al nivel ${user.level + 1}`}
                </span>
                <span className="text-fog">
                  {isMaxLevel ? `${user.totalXp} XP totales` : `${user.xp}/${user.xpToNext} XP`}
                </span>
              </div>
              <ProgressBar
                value={xpPercent}
                className="mt-2 h-1.5"
                label="Progreso de XP del perfil"
              />
              <p className="mt-2 text-[9.5px] text-muted">
                {isMaxLevel
                  ? '100% de la escala completada'
                  : `${xpPercent}% del siguiente nivel`}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[330px]">
          <HeroStat icon={Star} value={String(user.points)} label="Puntos" />
          <HeroStat icon={Medal} value={String(earnedCount)} label="Logros" />
          <HeroStat
            icon={Trophy}
            value={rankPosition > 0 ? `#${rankPosition}` : '—'}
            label="Posición"
          />
        </div>
      </div>
    </section>
  )
}
