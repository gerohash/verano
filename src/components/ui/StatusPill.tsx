import { Check } from 'lucide-react'
import { cn } from '../../lib/cn'

export type MissionStatus = 'progress' | 'done' | 'available'

const STATUS = {
  progress: {
    label: 'En proceso',
    className: 'border-[#244134] bg-[#14241d] text-mint',
  },
  done: {
    label: 'Completada',
    className: 'border-[#2a4030] bg-[#16251a] text-[#a7e0ab]',
  },
  available: {
    label: 'Disponible',
    className: 'border-line bg-[#161d2a] text-fog',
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
      ) : (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', status === 'progress' ? 'bg-mint' : 'bg-gold')}
        />
      )}
      {current.label}
    </span>
  )
}
