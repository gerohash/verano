import { useEffect, useRef, useState } from 'react'
import { MoreVertical, Pencil, Trash2 } from 'lucide-react'
import type { MissionView } from '../../data/missions'

interface MissionMenuProps {
  mission: MissionView
  onEdit: (mission: MissionView) => void
  onDelete: (mission: MissionView) => void
}

/** Menú ⋮ de administración en la esquina de cada tarjeta. */
export function MissionMenu({ mission, onEdit, onDelete }: MissionMenuProps) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        aria-label={`Opciones de ${mission.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-line/80 bg-[#0b0f19]/80 text-fog backdrop-blur transition hover:border-warmLine hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <div
          role="menu"
          // El menú vive dentro del wrapper, pero detenemos el evento para que
          // ningún handler global de click-outside lo desmonte antes del click.
          onMouseDown={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className="absolute right-0 top-full z-40 mt-2 w-40 animate-[soft-in_140ms_ease-out_both] rounded-xl border border-line bg-[#0e1420] p-1 shadow-2xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onEdit(mission)
              setOpen(false)
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[12px] text-fog transition hover:bg-white/[0.04] hover:text-white"
          >
            <Pencil size={14} strokeWidth={1.8} className="text-muted" />
            Editar
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDelete(mission)
              setOpen(false)
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[12px] text-[#e2a297] transition hover:bg-[#2a1a17]"
          >
            <Trash2 size={14} strokeWidth={1.8} />
            Eliminar
          </button>
        </div>
      )}
    </div>
  )
}
