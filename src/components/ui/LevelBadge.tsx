import { useEffect, useId, useRef, useState } from 'react'
import {
  BookOpen,
  Brain,
  Crown,
  Gem,
  GraduationCap,
  PawPrint,
  type LucideIcon,
} from 'lucide-react'
import { LEVELS } from '../../data/users'
import { cn } from '../../lib/cn'

type LevelBadgeSize = 'sm' | 'md'
type TooltipAlign = 'start' | 'center' | 'end'

interface LevelVisual {
  icon: LucideIcon
  className: string
}

const LEVEL_VISUALS: Record<number, LevelVisual> = {
  1: {
    icon: PawPrint,
    className: 'border-[#334155] bg-[#111827] text-[#9aa7b8]',
  },
  2: {
    icon: BookOpen,
    className: 'border-[#2a4a3d] bg-[#10201a] text-[#84d7b6]',
  },
  3: {
    icon: GraduationCap,
    className: 'border-[#263f5a] bg-[#0f1a26] text-[#7cb8e8]',
  },
  4: {
    icon: Brain,
    className: 'border-[#3b3355] bg-[#1b1730] text-[#c5b8f0]',
  },
  5: {
    icon: Gem,
    className: 'border-[#5a4a20] bg-[#2a2412] text-gold',
  },
  6: {
    icon: Crown,
    className: 'border-[#4a2a24] bg-[#211411] text-[#f0b8ad]',
  },
}

const SIZE_STYLES: Record<LevelBadgeSize, string> = {
  sm: 'h-6 min-w-6',
  md: 'h-7 min-w-7',
}

const ICON_SIZES: Record<LevelBadgeSize, number> = {
  sm: 12,
  md: 13,
}

const ALIGN_STYLES: Record<TooltipAlign, string> = {
  start: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  end: 'right-0',
}

export interface LevelBadgeProps {
  level: number
  /** Nombre del rango tal como viene de `LEVELS` / `user.levelName`. */
  levelName?: string
  size?: LevelBadgeSize
  /** Muestra el nombre del rango dentro de la insignia. */
  showLabel?: boolean
  /** Permite desactivar el tooltip cuando ya hay una etiqueta visible. */
  showTooltip?: boolean
  tooltipAlign?: TooltipAlign
  className?: string
}

/**
 * Insignia compacta del rango de XP.
 * El nombre del rango aparece al pasar el cursor, al enfocar o al tocar la insignia.
 */
export function LevelBadge({
  level,
  levelName,
  size = 'sm',
  showLabel = false,
  showTooltip = true,
  tooltipAlign = 'center',
  className,
}: LevelBadgeProps) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const tooltipId = useId()
  const safeLevel = Math.min(6, Math.max(1, Math.round(level)))
  const visual = LEVEL_VISUALS[safeLevel] ?? LEVEL_VISUALS[1]
  const levelDefinition =
    LEVELS.find((entry) => entry.level === safeLevel) ?? LEVELS[0]
  const Icon = visual.icon
  const label = levelName?.trim() || levelDefinition.title
  const description = `Nivel ${safeLevel} · ${label}`
  const tooltipVisible = showTooltip && open

  useEffect(() => {
    if (!tooltipVisible) return

    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [tooltipVisible])

  return (
    <span ref={wrapperRef} className={cn('relative inline-flex shrink-0', className)}>
      <button
        type="button"
        aria-label={description}
        aria-expanded={tooltipVisible}
        aria-describedby={tooltipVisible ? tooltipId : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onPointerDown={(event) => {
          event.stopPropagation()
          setOpen(true)
        }}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-full border px-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50',
          SIZE_STYLES[size],
          visual.className,
          showLabel && 'pr-2',
        )}
      >
        <Icon size={ICON_SIZES[size]} strokeWidth={1.9} />
        {showLabel && (
          <span className="text-[9.5px] font-semibold tracking-[-0.01em]">
            {label}
          </span>
        )}
      </button>

      {tooltipVisible && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            'pointer-events-none absolute top-full z-50 mt-2 whitespace-nowrap rounded-lg border border-line bg-[#0b101b] px-2.5 py-1.5 text-[9.5px] font-medium text-fog shadow-2xl animate-soft-in',
            ALIGN_STYLES[tooltipAlign],
          )}
        >
          {description}
        </span>
      )}
    </span>
  )
}
