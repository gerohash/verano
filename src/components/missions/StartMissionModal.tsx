import { Play, Star, Zap } from 'lucide-react'
import type { MissionView } from '../../data/missions'
import { ModalShell } from '../ui/ModalShell'

interface StartMissionModalProps {
  mission: MissionView | null
  onClose: () => void
  onConfirm: () => void
}

export function StartMissionModal({
  mission,
  onClose,
  onConfirm,
}: StartMissionModalProps) {
  return (
    <ModalShell
      open={Boolean(mission)}
      onClose={onClose}
      labelledBy="start-mission-title"
      className="max-w-[460px]"
    >
      {mission && (
        <div className="p-5 sm:p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/30 bg-gold/[0.08] text-gold shadow-[0_0_28px_-10px_rgba(229,193,88,0.7)]">
            <Play size={18} strokeWidth={2} fill="currentColor" />
          </span>

          <p className="mt-4 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-gold/80">
            Nueva aventura
          </p>
          <h2
            id="start-mission-title"
            className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-white"
          >
            ¿Quieres empezar esta aventura?
          </h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Vas a poner en marcha{' '}
            <span className="font-medium text-white">“{mission.title}”</span>.{' '}
            {mission.requiresValidation
              ? 'Cuando la termines, va a quedar pendiente de validación por otro integrante. La XP se acredita al aprobarla.'
              : 'Cuando la termines, vas a sumar sus recompensas.'}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-line/70 bg-[#0b101b]/70 px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] text-fog">
              <Star size={12} strokeWidth={1.8} className="text-gold" />
              +{mission.points} puntos
            </span>
            <span className="text-muted/40">·</span>
            <span className="flex items-center gap-1.5 text-[11px] text-fog">
              <Zap size={12} strokeWidth={1.8} className="text-gold" />
              +{mission.xp} XP
            </span>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              En otro momento
            </button>
            <button type="button" onClick={onConfirm} className="btn-gold h-10 px-5">
              <Play size={13} strokeWidth={2.2} fill="currentColor" />
              Sí
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  )
}
