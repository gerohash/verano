import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getIndividualRanking } from '../../data/rankings'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'

export function RankingCard() {
  const { user, users } = useAuth()
  const ranking = getIndividualRanking(users)

  return (
    <section className="card p-6" aria-labelledby="ranking-title">
      <div className="flex items-start justify-between gap-3">
        <h2 id="ranking-title" className="text-[15.5px] font-semibold text-white">
          Ranking Individual
        </h2>
        <Link to="/rankings" className="icon-btn -mr-2 -mt-2" aria-label="Ver ranking completo">
          <ArrowUpRight size={16} strokeWidth={1.7} />
        </Link>
      </div>

      <div className="mt-3.5 flex items-center justify-between">
        <span className="eyebrow">Top {ranking.length} · Esta temporada</span>
        <span className="eyebrow">Puntos · XP</span>
      </div>

      <ul className="mt-2 space-y-0.5">
        {ranking.map((member, index) => {
          const isMe = member.id === user?.id
          return (
            <li
              key={member.id}
              className={cn(
                '-mx-2 flex items-center gap-3 rounded-lg border border-transparent px-2 py-2',
                isMe && 'border-warmLine/70 bg-warm',
              )}
            >
              <span className="w-3 shrink-0 text-[10.5px] text-muted">
                {member.points > 0 ? index + 1 : '—'}
              </span>
              <Avatar user={member} size="xs" />
              <span className="flex min-w-0 items-center gap-2">
                <span className={cn('truncate text-[12.5px]', isMe ? 'text-white' : 'text-fog')}>
                  {member.name}
                </span>
                {isMe && (
                  <span className="rounded bg-[#3a3320] px-1.5 py-0.5 text-[8.5px] font-semibold tracking-[0.08em] text-gold">
                    TÚ
                  </span>
                )}
              </span>
              <span className="ml-auto text-right">
                <span className="block text-[12.5px] leading-none tabular-nums text-white/90">
                  {member.points}
                </span>
                <span className="mt-1 block text-[8.5px] leading-none text-muted">
                  {member.totalXp} XP
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
