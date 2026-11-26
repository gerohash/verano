import { Check, Clock3 } from 'lucide-react'
import type { MissionStatus } from '../../data/missions'
import { cn } from '../../lib/cn'

const STATUS = {
  progress: {
    label: 'En proceso',
    className: 'border-mint/20 bg-mint/[0.08] text-mint',
  },
  pending: {
    label: 'Pendiente',
    className: 'border-warmLine/70 bg-warm text-gold',
  },
  done: {
    label: 'Completada',
    className: 'border-mint/20 bg-mint/[0.12] text-mint',
  },
  available: {
    label: 'Disponible',
    className: 'border-line bg-panelSoft text-fog',
  },
} as const

export function StatusPill({ status }: { status: MissionStatus }) {
  const current = STATUS[status]

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium',
        current.className,
      )}
    >
      {status === 'done' ? (
        <Check size={11} strokeWidth={2.4} />
      ) : status === 'pending' ? (
        <Clock3 size={11} strokeWidth={2} />
      ) : (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', status === 'progress' ? 'bg-mint' : 'bg-gold')}
        />
      )}
      {current.label}
    </span>
  )
}
