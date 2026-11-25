import { useEffect, useRef, useState } from 'react'
import { MoreVertical, Pencil, Trash2, UserPlus } from 'lucide-react'
import type { Achievement } from '../../data/achievements'

interface AchievementMenuProps {
  achievement: Achievement
  onAward: (achievement: Achievement) => void
  onEdit: (achievement: Achievement) => void
  onDelete: (achievement: Achievement) => void
}

/** Menú ⋮ de administración para asignar, editar o eliminar logros. */
export function AchievementMenu({
  achievement,
  onAward,
  onEdit,
  onDelete,
}: AchievementMenuProps) {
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
    <div ref={wrapperRef} className="relative z-20">
      <button
        type="button"
        aria-label={`Opciones de ${achievement.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-7 w-7 items-center justify-center rounded-lg border border-line/80 bg-[#0b0f19]/80 text-muted transition hover:border-warmLine hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
      >
        <MoreVertical size={14} />
      </button>

      {open && (
        <div
          role="menu"
          // Evita que el listener de "click outside" del documento se ejecute
          // antes del click real del botón y desmonte el menú sin ejecutar la acción.
          onMouseDown={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className="absolute right-0 top-full z-40 mt-2 w-44 animate-[soft-in_140ms_ease-out_both] rounded-xl border border-line bg-[#0e1420] p-1 shadow-2xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onAward(achievement)
              setOpen(false)
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[12px] text-fog transition hover:bg-white/[0.04] hover:text-white"
          >
            <UserPlus size={14} strokeWidth={1.8} className="text-gold" />
            Asignar
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onEdit(achievement)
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
              onDelete(achievement)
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
