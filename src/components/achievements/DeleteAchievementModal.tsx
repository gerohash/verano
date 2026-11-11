import { AlertTriangle } from 'lucide-react'
import type { Achievement } from '../../data/achievements'
import { ModalShell } from '../ui/ModalShell'

interface DeleteAchievementModalProps {
  achievement: Achievement | null
  onClose: () => void
  onConfirm: () => void
}

export function DeleteAchievementModal({
  achievement,
  onClose,
  onConfirm,
}: DeleteAchievementModalProps) {
  const earnedCount = achievement?.earnedBy.length ?? 0

  return (
    <ModalShell
      open={Boolean(achievement)}
      onClose={onClose}
      labelledBy="delete-achievement-title"
      className="max-w-[440px]"
    >
      <div className="p-5 sm:p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#4a2a24] bg-[#2a1a17] text-[#e2a297]">
          <AlertTriangle size={19} strokeWidth={1.7} />
        </span>

        <h2
          id="delete-achievement-title"
          className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-white"
        >
          ¿Eliminar este logro?
        </h2>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          Vas a eliminar{' '}
          <span className="font-medium text-white">“{achievement?.title}”</span> de la
          colección. Esta acción no se puede deshacer.
        </p>

        {earnedCount > 0 && (
          <p className="mt-3 rounded-lg border border-[#4a2a24] bg-[#2a1a17]/50 px-3 py-2 text-[10.5px] leading-relaxed text-[#e2a297]">
            {earnedCount === 1
              ? 'Un integrante ya lo consiguió: también desaparecerá de su perfil.'
              : `${earnedCount} integrantes ya lo consiguieron: también desaparecerá de sus perfiles.`}
          </p>
        )}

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
            Eliminar logro
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
