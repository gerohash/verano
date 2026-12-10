import { useEffect, useState } from 'react'
import {
  Check,
  Clock3,
  Dices,
  Sparkles,
  Star,
  Swords,
  UserRound,
  UsersRound,
  X,
  Zap,
} from 'lucide-react'
import {
  countProposalVotes,
  formatProposalDuration,
  isProposalExpired,
  isProposalTie,
  proposalAgeMs,
  proposalRemainingMs,
  type MissionProposal,
  type MissionVote,
} from '../../data/missionProposals'
import {
  getMissionAssignedMembers,
  isMissionForEveryone,
} from '../../data/missions'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'

interface MissionProposalCardProps {
  proposal: MissionProposal
  voting: boolean
  resolving: boolean
  onVote: (proposal: MissionProposal, vote: MissionVote) => void
  onTiebreak: (proposal: MissionProposal) => void
}

export function MissionProposalCard({
  proposal,
  voting,
  resolving,
  onVote,
  onTiebreak,
}: MissionProposalCardProps) {
  const { user, users } = useAuth()
  const [now, setNow] = useState(() => Date.now())
  const { yes, no } = countProposalVotes(proposal.votes)
  const tied = isProposalTie(proposal.votes)
  const expired = isProposalExpired(proposal.createdAt, now)
  const ageMs = proposalAgeMs(proposal.createdAt, now)
  const remainingMs = proposalRemainingMs(proposal.createdAt, now)
  const voterCount = Math.max(
    4,
    users.filter((member) => Boolean(member.profileId)).length,
  )
  const allVoted = yes + no >= voterCount
  const tiebreakReady = tied && (expired || allVoted)
  const timingLabel = expired
    ? `Abierta hace ${formatProposalDuration(ageMs)}`
    : `Cierra en ${formatProposalDuration(remainingMs)}`
  const myVote = user ? proposal.votes[user.id] : undefined
  const proposer = proposal.createdBy
    ? users.find((member) => member.profileId === proposal.createdBy)
    : undefined
  const assignedMembers = getMissionAssignedMembers(proposal, users)
  const forEveryone = isMissionForEveryone(proposal, users)
  const assignedNames = assignedMembers.map((member) => member.name).join(' + ')
  const pendingVoters = users.filter(
    (member) => Boolean(member.profileId) && !proposal.votes[member.id],
  )
  const busy = voting || resolving

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <article className="card flex h-full flex-col p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-gold/20 bg-gold/[0.06] px-2.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-gold/90">
            {proposal.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-line bg-[#0b101b] px-2.5 py-0.5 text-[9.5px] font-medium text-fog">
            {proposal.isDuo ? (
              <Swords size={10} strokeWidth={1.9} className="text-gold" />
            ) : proposal.isGroup ? (
              <UsersRound size={10} strokeWidth={1.9} className="text-mint" />
            ) : (
              <UserRound size={10} strokeWidth={1.9} className="text-[#9db8e8]" />
            )}
            {proposal.isDuo
              ? 'Dupla 2v2'
              : proposal.isGroup
                ? 'Grupal'
                : 'Individual'}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full border border-line bg-[#0b101b] px-2.5 py-0.5 text-[9.5px] font-medium text-fog"
            title={new Date(proposal.createdAt).toLocaleString('es-AR')}
          >
            <Clock3
              size={10}
              strokeWidth={1.9}
              className={expired ? 'text-gold' : 'text-muted'}
            />
            {timingLabel}
          </span>
        </div>

        {proposer && (
          <span className="inline-flex items-center gap-1.5 text-[10px] text-muted">
            <Avatar user={proposer} size="xs" />
            <span>
              Propone <span className="font-medium text-fog">{proposer.name}</span>
            </span>
          </span>
        )}
      </div>

      <h3 className="mt-3 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-white">
        {proposal.title}
      </h3>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
        {proposal.description}
      </p>

      {!forEveryone && assignedMembers.length > 0 && (
        <div className="mt-2 flex min-w-0 items-center gap-2 rounded-lg border border-line/70 bg-white/[0.015] px-2.5 py-2">
          <span className="shrink-0 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-muted">
            Asignada a
          </span>
          <span className="flex shrink-0 items-center -space-x-1.5">
            {assignedMembers.map((member) => (
              <Avatar
                key={member.id}
                user={member}
                size="xs"
                className="ring-2 ring-panel"
              />
            ))}
          </span>
          <span className="min-w-0 truncate text-[10.5px] text-[#9db8e8]">
            {assignedNames}
          </span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full border border-gold/20 bg-gold/[0.06] px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
          <Star size={9} strokeWidth={2} />
          {proposal.points} pts
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-gold/20 bg-gold/[0.06] px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
          <Zap size={9} strokeWidth={2} />
          {proposal.xp} XP
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-[#0b101b] px-2 py-0.5 text-[10px] text-muted">
          <Sparkles size={9} strokeWidth={1.9} />
          {proposal.type}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-mint/25 bg-mint/[0.06] px-3 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-mint/80">
            SÍ
          </p>
          <p className="mt-0.5 text-[20px] font-semibold leading-none text-mint">
            {yes}
          </p>
        </div>
        <div className="rounded-xl border border-[#f472b6]/25 bg-[#f472b6]/[0.06] px-3 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#f9a8d4]/80">
            NO
          </p>
          <p className="mt-0.5 text-[20px] font-semibold leading-none text-[#f9a8d4]">
            {no}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <p className="eyebrow mb-1.5">Votos de los 4</p>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(proposal.votes).length > 0 ? (
            Object.entries(proposal.votes).map(([slug, vote]) => {
              const member = users.find((item) => item.id === slug)
              const isYes = vote === 'yes'

              return (
                <span
                  key={slug}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-medium',
                    isYes
                      ? 'border-mint/25 bg-mint/[0.07] text-mint'
                      : 'border-[#f472b6]/25 bg-[#f472b6]/[0.07] text-[#f9a8d4]',
                  )}
                >
                  {isYes ? (
                    <Check size={9} strokeWidth={2.4} />
                  ) : (
                    <X size={9} strokeWidth={2.4} />
                  )}
                  {member?.name ?? slug}
                </span>
              )
            })
          ) : (
            <span className="text-[10px] text-muted">Todavía no hay votos.</span>
          )}
        </div>
        {pendingVoters.length > 0 && (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[9.5px] text-muted">
            <Clock3 size={9} strokeWidth={2} />
            Faltan: {pendingVoters.map((member) => member.name).join(', ')}
          </p>
        )}
      </div>

      {tiebreakReady ? (
        <div className="mt-auto pt-4">
          <div className="rounded-xl border border-gold/30 bg-gold/[0.06] p-3 text-center">
            <p className="text-[11px] font-bold leading-relaxed text-gold">
              ⚖️ ¡Empate! Se define con un 1–100
            </p>
            <button
              type="button"
              onClick={() => onTiebreak(proposal)}
              disabled={busy}
              className="btn-gold mt-2.5 h-9 w-full px-3 text-[11.5px]"
            >
              <Dices size={14} strokeWidth={1.9} />
              🎲 Tirar 1–100 (Desempatar)
            </button>
            <p className="mt-1.5 text-[9.5px] text-gold-soft/80">
              1–50 gana SÍ · 51–100 gana NO
            </p>
          </div>
        </div>
      ) : myVote ? (
        <p className="mt-auto pt-4 text-[10.5px] text-muted">
          Votaste{' '}
          <span
            className={cn(
              'font-semibold',
              myVote === 'yes' ? 'text-mint' : 'text-[#f9a8d4]',
            )}
          >
            {myVote === 'yes' ? 'SÍ' : 'NO'}
          </span>
          . Esperando al resto del grupo.
        </p>
      ) : (
        <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
          <button
            type="button"
            onClick={() => onVote(proposal, 'yes')}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-mint/35 bg-mint/[0.08] px-3 text-[11.5px] font-semibold text-mint transition hover:bg-mint/[0.14] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check size={14} strokeWidth={2.2} />
            Votar SÍ
          </button>
          <button
            type="button"
            onClick={() => onVote(proposal, 'no')}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#f472b6]/35 bg-[#f472b6]/[0.08] px-3 text-[11.5px] font-semibold text-[#f9a8d4] transition hover:bg-[#f472b6]/[0.14] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X size={14} strokeWidth={2.2} />
            Votar NO
          </button>
        </div>
      )}
    </article>
  )
}
