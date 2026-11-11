import { Compass, Images, Timer } from 'lucide-react'
import type { ProfileDetails } from '../../data/profile'

interface ProfileRecordsProps {
  details: ProfileDetails
}

export function ProfileRecords({ details }: ProfileRecordsProps) {
  return (
    <section aria-labelledby="profile-records-title">
      <div>
        <p className="eyebrow">En números</p>
        <h2
          id="profile-records-title"
          className="mt-1 text-[17px] font-semibold text-white"
        >
          Récords y estadísticas
        </h2>
        <p className="mt-1 text-[11px] text-muted">Los detalles que hacen único tu verano.</p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <article className="card p-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-[#0d1320] text-gold">
            <Compass size={16} strokeWidth={1.7} />
          </span>
          <p className="mt-4 text-[9.5px] uppercase tracking-[0.16em] text-muted">
            Categoría favorita
          </p>
          <p className="mt-1.5 text-[19px] font-semibold text-white">
            {details.favoriteCategory}
          </p>
          <p className="mt-1.5 text-[10.5px] text-muted">Donde más te encontró el verano.</p>
        </article>

        <article className="card p-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-[#0d1320] text-[#d99a6c]">
            <Timer size={16} strokeWidth={1.7} />
          </span>
          <p className="mt-4 text-[9.5px] uppercase tracking-[0.16em] text-muted">
            Misión más rápida
          </p>
          <p className="mt-1.5 line-clamp-2 min-h-[42px] text-[14px] font-semibold leading-snug text-white">
            {details.fastestMission.title}
          </p>
          <p className="mt-1.5 text-[10.5px] text-muted">
            {details.fastestMission.time === '—'
              ? 'Todavía sin misiones completadas.'
              : `Completada en ${details.fastestMission.time}.`}
          </p>
        </article>

        <article className="card p-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-[#0d1320] text-[#7cb8e8]">
            <Images size={16} strokeWidth={1.7} />
          </span>
          <p className="mt-4 text-[9.5px] uppercase tracking-[0.16em] text-muted">
            Aportes al Archivo
          </p>
          <p className="mt-1.5 text-[19px] font-semibold text-white">
            {details.archiveContributions}{' '}
            {details.archiveContributions === 1 ? 'recuerdo' : 'recuerdos'}
          </p>
          <p className="mt-1.5 text-[10.5px] text-muted">Fotos y videos compartidos.</p>
        </article>
      </div>
    </section>
  )
}
