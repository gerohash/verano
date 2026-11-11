import { AlertTriangle } from 'lucide-react'
import type { MissionView } from '../../data/missions'
import { ModalShell } from '../ui/ModalShell'

interface DeleteMissionModalProps {
  mission: MissionView | null
  onClose: () => void
  onConfirm: () => void
}

export function DeleteMissionModal({ mission, onClose, onConfirm }: DeleteMissionModalProps) {
  return (
    <ModalShell open={Boolean(mission)} onClose={onClose} labelledBy="delete-mission-title" className="max-w-[440px]">
      <div className="p-5 sm:p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#4a2a24] bg-[#2a1a17] text-[#e2a297]">
          <AlertTriangle size={19} strokeWidth={1.7} />
        </span>

        <h2
          id="delete-mission-title"
          className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-white"
        >
          ¿Eliminar esta misión?
        </h2>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          Vas a eliminar{' '}
          <span className="font-medium text-white">“{mission?.title}”</span>. Esta acción no se
          puede deshacer.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#a84a3c] px-4 text-[12px] font-semibold text-white transition hover:bg-[#bf5747] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2a297]/50"
          >
            Eliminar misión
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
