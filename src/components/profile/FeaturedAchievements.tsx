import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Lock } from 'lucide-react'
import type { Achievement } from '../../data/achievements'
import { AchievementEmblem } from '../achievements/AchievementEmblem'

interface FeaturedAchievementsProps {
  achievements: Achievement[]
}

export function FeaturedAchievements({ achievements }: FeaturedAchievementsProps) {
  const placeholders = Math.max(0, 3 - achievements.length)

  return (
    <section aria-labelledby="featured-achievements-title">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Tu vitrina</p>
          <h2
            id="featured-achievements-title"
            className="mt-1 text-[17px] font-semibold text-white"
          >
            Logros destacados
          </h2>
          <p className="mt-1 text-[11px] text-muted">Tus tres trofeos favoritos del verano.</p>
        </div>
        <Link
          to="/logros"
          className="flex shrink-0 items-center gap-1 text-[11px] text-muted transition hover:text-gold"
        >
          Ver colección
          <ArrowUpRight size={12} />
        </Link>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {achievements.slice(0, 3).map((achievement) => (
          <article
            key={achievement.id}
            className="group relative overflow-hidden rounded-xl border border-line bg-[#0d1320] p-4 text-center transition hover:border-warmLine/60"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full opacity-[0.08] blur-2xl"
              style={{ background: achievement.color }}
            />
            <div className="relative flex justify-center">
              <AchievementEmblem
                achievement={achievement}
                earned
                size="md"
                className="transition duration-300 group-hover:-translate-y-0.5"
              />
            </div>
            <p
              className="relative mt-3 text-[8.5px] font-medium uppercase tracking-[0.16em]"
              style={{ color: achievement.color }}
            >
              {achievement.type}
            </p>
            <h3 className="relative mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-white">
              {achievement.title}
            </h3>
            <p className="relative mt-2 flex items-center justify-center gap-1 text-[9.5px] text-mint">
              <CheckCircle2 size={10} strokeWidth={2} />
              Conseguido
            </p>
          </article>
        ))}

        {Array.from({ length: placeholders }, (_, index) => (
          <article
            key={`placeholder-${index}`}
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-[#0b101b]/60 p-4 text-center"
          >
            <span className="flex h-[76px] w-[66px] items-center justify-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-[#0d1320] text-muted/50">
                <Lock size={16} strokeWidth={1.6} />
              </span>
            </span>
            <p className="mt-3 text-[8.5px] font-medium uppercase tracking-[0.16em] text-muted/60">
              Próximo trofeo
            </p>
            <h3 className="mt-1 text-[13px] font-semibold text-muted/70">
              Por descubrir
            </h3>
            <p className="mt-2 text-[9.5px] text-muted/50">Seguí jugando para conseguirlo.</p>
          </article>
        ))}
      </div>
    </section>
  )
}
