import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Flame,
  Images,
  Star,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { TEAM_STATS, type TeamStat } from '../../data/rankings'
import { useAchievements } from '../../context/AchievementsContext'
import { useArchive } from '../../context/ArchiveContext'
import { useAuth } from '../../context/AuthContext'
import { useMissions } from '../../context/MissionsContext'
import { ProgressBar } from '../ui/ProgressBar'

const ICONS: Record<TeamStat['icon'], LucideIcon> = {
  users: UsersRound,
  star: Star,
  flame: Flame,
  images: Images,
}

const TONES: Record<TeamStat['icon'], string> = {
  users: 'text-mint',
  star: 'text-gold',
  flame: 'text-[#e08a7a]',
  images: 'text-[#7cb8e8]',
}

const PROGRESS_TARGET = 50

export function GroupRanking() {
  const { archive } = useArchive()
  const { achievements } = useAchievements()
  const { users } = useAuth()
  const { missions } = useMissions()

  const completed = missions.filter((mission) => mission.status === 'done').length
  const groupCompleted = missions.filter(
    (mission) => mission.isGroup && mission.status === 'done',
  ).length
  const groupPoints = users.reduce((total, member) => total + member.points, 0)
  const earnedAchievements = achievements.reduce(
    (total, achievement) => total + achievement.earnedBy.length,
    0,
  )
  const percent = Math.min(100, Math.round((completed / PROGRESS_TARGET) * 100))
  const achievementPercent = achievements.length
    ? Math.min(100, Math.round((earnedAchievements / achievements.length) * 100))
    : 0

  const stats = TEAM_STATS.map((stat) => {
    if (stat.id === 'archivo') return { ...stat, value: String(archive.length) }
    if (stat.id === 'misiones') {
      return { ...stat, value: `${groupCompleted} / 12` }
    }
    if (stat.id === 'puntos') {
      return {
        ...stat,
        value: String(groupPoints),
        detail: groupPoints > 0 ? 'Sumados por el grupo' : stat.detail,
      }
    }
    return stat
  })

  const breakdown = [
    { label: 'Misiones', value: `${completed} / ${PROGRESS_TARGET}`, percent },
    {
      label: 'Logros del grupo',
      value: `${earnedAchievements} / ${achievements.length}`,
      percent: achievementPercent,
    },
    { label: 'Días activos', value: '0 / 85', percent: 0 },
  ]

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = ICONS[stat.icon]
          return (
            <article key={stat.id} className="card p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-[#0d1320]">
                <Icon size={16} strokeWidth={1.7} className={TONES[stat.icon]} />
              </span>
              <p className="mt-4 text-[9.5px] uppercase tracking-[0.16em] text-muted">
                {stat.label}
              </p>
              <p className="mt-1.5 text-[25px] font-semibold leading-none tracking-[-0.03em] text-white">
                {stat.value}
              </p>
              <p className="mt-2 text-[10.5px] text-muted">{stat.detail}</p>
            </article>
          )
        })}
      </div>

      <section
        className="card relative overflow-hidden p-6 sm:p-7"
        aria-labelledby="group-progress-title"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-gold/[0.07] blur-3xl"
        />

        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-1.5">
              <UsersRound size={12} strokeWidth={1.8} className="text-mint" />
              Progreso colectivo
            </p>
            <h2
              id="group-progress-title"
              className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-white sm:text-[25px]"
            >
              {completed === 0
                ? 'El verano está por escribirse.'
                : 'El grupo va por buen camino.'}
            </h2>
            <p className="mt-1.5 text-[11.5px] text-muted">
              {completed} de {PROGRESS_TARGET} misiones completadas entre todos.
            </p>
          </div>

          <div className="text-right">
            <p className="text-[36px] font-semibold leading-none tracking-[-0.04em] text-gold">
              {percent}%
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-[0.16em] text-muted">
              del objetivo
            </p>
          </div>
        </div>

        <ProgressBar
          value={percent}
          className="relative mt-5 h-2"
          label="Progreso general de la temporada"
        />

        <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted">
          <span>
            Faltan {Math.max(0, PROGRESS_TARGET - completed)} misiones para el objetivo.
          </span>
          <span className="text-fog">Temporada 2026–2027</span>
        </div>

        <div className="relative mt-6 grid gap-4 border-t border-line/70 pt-5 sm:grid-cols-3">
          {breakdown.map((item) => (
            <div key={item.label}>
              <div className="flex items-center justify-between gap-3 text-[10px]">
                <span className="text-muted">{item.label}</span>
                <span className="text-fog">{item.value}</span>
              </div>
              <ProgressBar
                value={item.percent}
                tone={item.label === 'Misiones' ? 'gold' : 'mint'}
                className="mt-2 h-1"
                label={`Progreso de ${item.label}`}
              />
            </div>
          ))}
        </div>

        <Link
          to="/misiones"
          className="relative mt-5 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-white transition hover:text-gold"
        >
          Ver misiones grupales
          <ArrowRight size={13} strokeWidth={2} />
        </Link>
      </section>
    </div>
  )
}
