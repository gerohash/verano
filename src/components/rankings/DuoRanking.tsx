import { Crown, Swords } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getDuoRanking } from '../../data/rankings'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { ProgressBar } from '../ui/ProgressBar'

interface DuoRankingProps {
  /** En el Inicio se muestra apilado; en Rankings, en dos columnas. */
  compact?: boolean
}

export function DuoRanking({ compact = false }: DuoRankingProps) {
  const { users } = useAuth()
  const ranking = getDuoRanking(users)
  const totalPoints = ranking.reduce((total, duo) => total + duo.points, 0)
  const [duo1, duo2] = ranking
  const firstShare =
    totalPoints > 0 ? Math.round((duo1.points / totalPoints) * 100) : 50
  const secondShare = totalPoints > 0 ? 100 - firstShare : 50
  const leader =
    duo1.points === duo2.points
      ? null
      : duo1.points > duo2.points
        ? duo1
        : duo2
  const margin = Math.abs(duo1.points - duo2.points)

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="duo-ranking-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Ranking de Duplas</p>
          <h2
            id="duo-ranking-title"
            className="mt-1 text-[17px] font-semibold text-white"
          >
            Gero + Nico vs. Tomi + Mate
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-gold/[0.06] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-gold/90">
          <Swords size={11} strokeWidth={2} />
          2v2
        </span>
      </div>

      <div className={cn('mt-5 grid gap-3', !compact && 'lg:grid-cols-2')}>
        {ranking.map((duo) => {
          const share =
            totalPoints > 0
              ? Math.round((duo.points / totalPoints) * 100)
              : 0
          const isLeader = leader?.id === duo.id

          return (
            <article
              key={duo.id}
              className={cn(
                'rounded-xl border bg-[#0a0f19] p-3.5',
                isLeader
                  ? 'border-gold/35 shadow-[0_0_28px_-18px_rgba(229,193,88,0.8)]'
                  : 'border-line/80',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                    {duo.label}
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-semibold text-white">
                    {duo.formula}
                  </p>
                </div>
                <div className="flex shrink-0 items-start gap-2">
                  {isLeader && (
                    <Crown
                      size={15}
                      strokeWidth={1.9}
                      className="mt-1 text-gold"
                      aria-label="Dupla líder"
                    />
                  )}
                  <p className="text-right">
                    <span className="text-[25px] font-normal leading-none tracking-[-0.03em] text-white">
                      {duo.points}
                    </span>
                    <span className="ml-1 text-[9.5px] text-muted">pts</span>
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                {duo.members.map((member) => (
                  <div
                    key={member.id}
                    className="flex min-w-0 items-center gap-2 rounded-lg border border-line/60 bg-[#0f1622] px-2 py-1.5"
                  >
                    <Avatar user={member} size="xs" />
                    <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-fog">
                      {member.name}
                    </span>
                    <span className="shrink-0 text-[10.5px] font-semibold text-white">
                      {member.points} pts
                    </span>
                    <span className="hidden shrink-0 text-[9px] text-muted sm:inline">
                      {member.totalXp} XP
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between gap-3 text-[9.5px] text-muted">
                  <span>Puntaje de la dupla</span>
                  <span className="font-medium text-fog">{share}%</span>
                </div>
                <ProgressBar
                  value={share}
                  tone={duo.id === 'duo-1' ? 'gold' : 'mint'}
                  className="mt-1.5"
                  label={`Puntaje de ${duo.formula}`}
                />
              </div>
            </article>
          )
        })}
      </div>

      <div className="mt-4 rounded-xl border border-line/70 bg-[#0a0f19] p-3">
        <div className="flex items-center justify-between gap-3 text-[10px]">
          <span className="truncate font-semibold text-gold">
            {duo1.formula} · {duo1.points} pts
          </span>
          <span className="truncate text-right font-semibold text-mint">
            {duo2.formula} · {duo2.points} pts
          </span>
        </div>
        <div
          className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-[#1b2331]"
          role="img"
          aria-label={`Comparación de duplas: ${duo1.formula} ${firstShare}% y ${duo2.formula} ${secondShare}%`}
        >
          <span
            className="h-full bg-gradient-to-r from-[#c9a94e] to-gold transition-[width] duration-700"
            style={{ width: `${firstShare}%` }}
          />
          <span
            className="h-full bg-gradient-to-r from-[#5fbf9b] to-mint transition-[width] duration-700"
            style={{ width: `${secondShare}%` }}
          />
        </div>
        <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
          {totalPoints === 0
            ? 'Todavía no hay puntos de dupla. La primera misión 2v2 puede inclinar la balanza.'
            : leader
              ? `${leader.formula} va ${margin} ${margin === 1 ? 'punto' : 'puntos'} arriba.`
              : `Empate perfecto: ${duo1.points} puntos para cada dupla.`}
        </p>
      </div>
    </section>
  )
}
