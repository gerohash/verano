import { Crown } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getIndividualRanking } from '../../data/rankings'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { LevelBadge } from '../ui/LevelBadge'

const POSITION_STYLES = [
  'border-gold/40 bg-gold/10 text-gold',
  'border-[#5b6575]/50 bg-[#1a2230] text-[#c3ccda]',
  'border-[#7c5a3a]/50 bg-[#241a12] text-[#d99a6c]',
  'border-line bg-[#0f1622] text-muted',
]

export function IndividualRanking() {
  const { user, users } = useAuth()
  const ranking = getIndividualRanking(users)

  return (
    <section className="card p-4 sm:p-6" aria-labelledby="individual-ranking-title">
      <div className="flex flex-wrap items-end justify-between gap-3 px-1 pb-4">
        <div>
          <p className="eyebrow">Ranking Individual</p>
          <h2
            id="individual-ranking-title"
            className="mt-1 text-[17px] font-semibold text-white"
          >
            La carrera del verano
          </h2>
        </div>
        <div className="hidden items-center gap-2 text-[9px] font-medium uppercase tracking-[0.16em] text-muted sm:flex">
          <span className="w-[150px]">Nivel / XP</span>
          <span className="w-[90px] text-right">Puntos totales</span>
        </div>
      </div>

      <ul className="space-y-1.5">
        {ranking.map((member, index) => {
          const isMe = member.id === user?.id
          const position = member.points > 0 ? index + 1 : 0

          return (
            <li
              key={member.id}
              className={cn(
                'grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border px-3 py-3 transition sm:grid-cols-[46px_minmax(0,1fr)_150px_90px] sm:px-4',
                isMe
                  ? 'border-[#2b3a4f] bg-[#1e293b]'
                  : 'border-transparent hover:bg-white/[0.02]',
              )}
            >
              <div className="flex items-center">
                <span
                  className={cn(
                    'relative flex h-8 w-8 items-center justify-center rounded-full border text-[10.5px] font-semibold tabular-nums',
                    position > 0
                      ? POSITION_STYLES[position - 1] ?? POSITION_STYLES[3]
                      : POSITION_STYLES[3],
                  )}
                >
                  {position > 0 ? `#${position}` : '—'}
                  {position === 1 && (
                    <Crown
                      size={9}
                      strokeWidth={2}
                      className="absolute -right-1 -top-1 text-gold"
                    />
                  )}
                </span>
              </div>

              <div className="flex min-w-0 items-center gap-3">
                <Avatar user={member} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'truncate text-[13px] font-medium',
                        isMe ? 'text-white' : 'text-fog',
                      )}
                    >
                      {member.name}
                    </span>
                    <LevelBadge
                      level={member.level}
                      levelName={member.levelName}
                      size="sm"
                      tooltipAlign="start"
                    />
                    {isMe && (
                      <span className="shrink-0 rounded bg-[#3a3320] px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.08em] text-gold">
                        TÚ
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-muted sm:hidden">
                    Nivel {member.level} · {member.levelName} · {member.totalXp} XP
                  </p>
                </div>
              </div>

              <div className="hidden sm:block">
                <p className="text-[11.5px] text-fog">Nivel {member.level}</p>
                <p className="mt-0.5 text-[9.5px] text-muted">
                  {member.levelName} · {member.totalXp} XP
                </p>
              </div>

              <div className="text-right">
                <p className="text-[17px] font-semibold leading-none tabular-nums text-white">
                  {member.points}
                </p>
                <p className="mt-1 text-[8px] uppercase tracking-[0.14em] text-muted">
                  puntos
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      <p className="mt-4 px-1 text-[10px] text-muted">
        La fila resaltada es tu posición actual en la temporada.
      </p>
    </section>
  )
}
