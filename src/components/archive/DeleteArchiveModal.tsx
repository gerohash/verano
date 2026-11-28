import { AlertTriangle } from 'lucide-react'
import type { ArchiveItem } from '../../data/archive'
import { ModalShell } from '../ui/ModalShell'

interface DeleteArchiveModalProps {
  item: ArchiveItem | null
  busy?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function DeleteArchiveModal({
  item,
  busy = false,
  onClose,
  onConfirm,
}: DeleteArchiveModalProps) {
  return (
    <ModalShell
      open={Boolean(item)}
      onClose={busy ? () => undefined : onClose}
      labelledBy="delete-archive-title"
      className="max-w-[440px]"
    >
      <div className="p-5 sm:p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#4a2a24] bg-[#2a1a17] text-[#e2a297]">
          <AlertTriangle size={19} strokeWidth={1.7} />
        </span>

        <h2
          id="delete-archive-title"
          className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-white"
        >
          ¿Seguro que querés eliminar este recuerdo?
        </h2>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          Vas a borrar{' '}
          <span className="font-medium text-white">“{item?.title}”</span> del
          Archivo y de Supabase. Esta acción no se puede deshacer.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[12px] font-medium text-fog transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#a84a3c] px-4 text-[12px] font-semibold text-white transition hover:bg-[#bf5747] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2a297]/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Eliminando...' : 'Eliminar recuerdo'}
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
