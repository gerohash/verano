import { Link } from 'react-router-dom'
import { ArrowUpRight, Lock, Zap } from 'lucide-react'
import { useAchievements } from '../../context/AchievementsContext'
import { useAuth } from '../../context/AuthContext'
import { getEarnedAchievements } from '../../data/achievements'
import { AchievementEmblem } from '../achievements/AchievementEmblem'

export function RecentMedals() {
  const { user } = useAuth()
  const { achievements } = useAchievements()
  const earned = user ? getEarnedAchievements(achievements, user.id).slice(0, 4) : []

  return (
    <section aria-labelledby="medallas-title">
      <div className="flex items-end justify-between gap-4">
        <h2 id="medallas-title" className="text-[15.5px] font-semibold text-white">
          Medallas recientes
        </h2>
        <Link
          to="/logros"
          className="flex items-center gap-1 text-[11px] text-muted transition hover:text-gold"
        >
          Ver todas
          <ArrowUpRight size={12} />
        </Link>
      </div>

      {earned.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line bg-[#0c111c] px-5 py-8 text-center sm:flex-row sm:text-left">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-[#0e1420] text-muted/50">
            <Lock size={20} strokeWidth={1.6} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-semibold text-white">Todavía no hay medallas</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Cuando consigas tu primer logro, va a aparecer acá.
            </p>
          </div>
          <Link
            to="/logros"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[11px] font-medium text-fog transition hover:border-warmLine hover:text-white"
          >
            Explorar logros
            <ArrowUpRight size={12} />
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {earned.map((achievement) => (
            <article
              key={achievement.id}
              className="flex flex-col items-center rounded-xl border border-line bg-[#0d1320] px-3 py-6 text-center transition duration-200 hover:border-warmLine/60"
            >
              <AchievementEmblem achievement={achievement} earned size="sm" />
              <h3 className="mt-3 line-clamp-2 text-[12px] font-semibold leading-snug text-white">
                {achievement.title}
              </h3>
              <p className="mt-1.5 flex items-center gap-1 text-[9.5px] text-gold-soft">
                <Zap size={9} strokeWidth={2} />
                +{achievement.xp} XP
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
