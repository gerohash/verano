import { Link } from 'react-router-dom'
import { ArrowRight, UsersRound } from 'lucide-react'
import { useMissions } from '../../context/MissionsContext'
import { GROUP_PROGRESS } from '../../data/dashboard'
import { RingProgress } from '../ui/RingProgress'

export function GroupProgressCard() {
  const { missions } = useMissions()
  const completed = missions.filter((mission) => mission.status === 'done').length
  const percent = Math.min(
    100,
    Math.round((completed / GROUP_PROGRESS.target) * 100),
  )

  return (
    <section className="card p-6" aria-labelledby="grupo-title">
      <div className="flex items-start justify-between gap-3">
        <h2 id="grupo-title" className="text-[15.5px] font-semibold text-white">
          Progreso Grupal
        </h2>
        <UsersRound size={17} strokeWidth={1.6} className="mt-0.5 text-muted" />
      </div>

      <div className="mt-5 flex items-center gap-5">
        <RingProgress percent={percent} />

        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-snug text-white">
            {completed === 0 ? 'El verano está por escribirse.' : 'Juntos llegamos más lejos.'}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            {completed} de {GROUP_PROGRESS.target} misiones completadas
          </p>
        </div>
      </div>

      <p className="mt-5 text-[11px] text-muted">Cada misión cuenta. Súmate al verano.</p>

      <Link to="/misiones" className="btn-gold mt-4 w-full">
        Explorar Misiones
        <ArrowRight size={14} strokeWidth={2} />
      </Link>
    </section>
  )
}
