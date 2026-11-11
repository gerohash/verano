import { Medal, Star, Zap } from 'lucide-react'
import { useAchievements } from '../../context/AchievementsContext'
import { useAuth } from '../../context/AuthContext'
import { countEarnedAchievements } from '../../data/achievements'
import { Avatar } from '../ui/Avatar'
import { ProgressBar } from '../ui/ProgressBar'

interface StatProps {
  icon: typeof Star
  label: string
  value: number
}

function Stat({ icon: Icon, label, value }: StatProps) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
        <Icon size={13} strokeWidth={1.8} className="text-gold" />
        {label}
      </p>
      <p className="mt-2.5 text-[33px] font-normal leading-none tracking-[-0.03em] text-white">
        {value}
      </p>
    </div>
  )
}

export function PlayerCard() {
  const { user } = useAuth()
  const { achievements } = useAchievements()
  if (!user) return null

  const isMaxLevel = user.xpToNext === 0
  const xpPercent = isMaxLevel
    ? 100
    : Math.min(100, Math.round((user.xp / user.xpToNext) * 100))
  const earnedAchievements = countEarnedAchievements(achievements, user.id)

  return (
    <section className="card p-6 sm:p-7" aria-label="Tu progreso">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
        <div className="min-w-0 lg:w-[43%] lg:pr-8">
          <div className="flex items-center gap-3.5">
            <Avatar user={user} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-[23px] font-semibold tracking-[-0.01em] text-white">
                {user.name}
              </p>
              <p className="mt-0.5 text-[12px] text-muted">
                Nivel {user.level} · {user.levelName}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="text-muted">
                {isMaxLevel ? 'Nivel máximo alcanzado' : `Camino al nivel ${user.level + 1}`}
              </span>
              <span className="text-fog">
                {isMaxLevel ? `${user.totalXp} XP totales` : `${user.xp}/${user.xpToNext} XP`}
              </span>
            </div>
            <ProgressBar value={xpPercent} className="mt-2" label="Progreso al siguiente nivel" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-line pt-5 lg:flex-1 lg:border-l lg:border-t-0 lg:border-line lg:pl-8 lg:pt-0">
          <Stat icon={Star} label="Puntos" value={user.points} />
          <Stat icon={Zap} label="XP total" value={user.totalXp} />
          <Stat icon={Medal} label="Logros" value={earnedAchievements} />
        </div>
      </div>
    </section>
  )
}
