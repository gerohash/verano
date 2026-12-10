import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Sparkles, Vote } from 'lucide-react'
import {
  type MissionProposal,
  type MissionVote,
} from '../../data/missionProposals'
import { useMissionProposals } from '../../context/MissionProposalsContext'
import { useToast } from '../../context/ToastContext'
import { MissionProposalCard } from './MissionProposalCard'
import { TiebreakModal } from './TiebreakModal'

export function MissionProposalsSection() {
  const {
    proposals,
    loading,
    localFallback,
    resolvingId,
    voteProposal,
    tiebreakProposal,
  } = useMissionProposals()
  const { showNotice } = useToast()
  const [votingKey, setVotingKey] = useState<string | null>(null)
  const [tiebreakTarget, setTiebreakTarget] = useState<MissionProposal | null>(
    null,
  )

  async function handleVote(proposal: MissionProposal, vote: MissionVote) {
    if (votingKey || resolvingId) return

    setVotingKey(`${proposal.id}:${vote}`)

    try {
      const resolution = await voteProposal(proposal.id, vote)

      if (resolution?.outcome === 'approved') {
        showNotice('¡Misión aprobada por mayoría y añadida!', 'success')
      } else if (resolution?.outcome === 'rejected') {
        showNotice('Misión rechazada por mayoría y eliminada', 'error')
      }
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : 'No pudimos guardar tu voto.',
        'error',
      )
    } finally {
      setVotingKey(null)
    }
  }

  async function handleTiebreak(number: number) {
    if (!tiebreakTarget) return

    try {
      const result = await tiebreakProposal(tiebreakTarget.id, number)

      if (result.outcome === 'yes') {
        showNotice(
          `¡Salió ${result.number}! Gana el SÍ — Misión añadida`,
          'success',
        )
      } else {
        showNotice(
          `¡Salió ${result.number}! Gana el NO — Misión eliminada`,
          'error',
        )
      }
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : 'No pudimos resolver el desempate.',
        'error',
      )
      throw error
    }
  }

  const pendingLabel =
    proposals.length === 1
      ? '1 propuesta pendiente'
      : `${proposals.length} propuestas pendientes`

  return (
    <section
      aria-labelledby="mission-proposals-title"
      className="relative overflow-hidden rounded-2xl border border-gold/20 bg-[radial-gradient(circle_at_top_left,rgba(229,193,88,0.09),transparent_46%),linear-gradient(180deg,rgba(17,22,34,0.92),rgba(11,15,25,0.92))] p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="theme-dot h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_10px_rgba(229,193,88,0.55)]" />
            <p className="eyebrow text-gold/80">Votación grupal</p>
          </div>
          <h2
            id="mission-proposals-title"
            className="mt-1.5 text-[25px] font-semibold tracking-[-0.03em] text-white"
          >
            Misiones por votar
          </h2>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted">
            Cuando votan los 4 o pasan 24 horas, gana la mayoría. Si hay empate
            con votos, el 1–100 define: 1–50 SÍ y 51–100 NO.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/[0.07] px-3 py-1.5 text-[11px] font-semibold text-gold">
            <Vote size={13} strokeWidth={1.9} />
            {pendingLabel}
          </span>
          <Link
            to="/misiones"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-[#0b101b] px-3 text-[11px] font-medium text-white transition hover:border-gold/40 hover:bg-[#111827]"
          >
            <Plus size={13} strokeWidth={2.1} />
            Proponer
          </Link>
        </div>
      </div>

      {localFallback && (
        <p className="mt-4 rounded-lg border border-gold/20 bg-gold/[0.05] px-3 py-2 text-[10.5px] leading-relaxed text-gold-soft/90">
          Modo local: la tabla <span className="font-mono">mission_proposals</span>{' '}
          todavía no está migrada. Las propuestas y votos se guardan en este
          navegador. Ejecutá{' '}
          <span className="font-mono">supabase/step8-mission-proposals.sql</span>{' '}
          y{' '}
          <span className="font-mono">
            supabase/step13-mission-proposal-expiry.sql
          </span>{' '}
          para activar la votación y la resolución a las 24 horas.
        </p>
      )}

      {loading ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-[290px] animate-pulse rounded-xl border border-line bg-[#0b101b]"
            />
          ))}
        </div>
      ) : proposals.length > 0 ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {proposals.map((proposal) => (
            <MissionProposalCard
              key={proposal.id}
              proposal={proposal}
              voting={Boolean(votingKey?.startsWith(`${proposal.id}:`))}
              resolving={resolvingId === proposal.id}
              onVote={(item, vote) => void handleVote(item, vote)}
              onTiebreak={setTiebreakTarget}
            />
          ))}
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-panel/40 px-6 py-9 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-[#111622] text-gold">
            <Sparkles size={19} strokeWidth={1.6} />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-white">
            No hay misiones esperando votos.
          </p>
          <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted">
            Cualquier integrante puede proponer una desde Misiones o el Mapa.
            Cuando llegue, aparecerá acá para votar.
          </p>
          <Link to="/misiones" className="btn-gold mt-4 h-9 px-3.5 text-[11.5px]">
            <Plus size={13} strokeWidth={2.2} />
            Proponer misión
          </Link>
        </div>
      )}

      <TiebreakModal
        proposal={tiebreakTarget}
        onClose={() => setTiebreakTarget(null)}
        onResolve={handleTiebreak}
      />
    </section>
  )
}
