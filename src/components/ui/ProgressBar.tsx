import { cn } from '../../lib/cn'

interface ProgressBarProps {
  value: number
  tone?: 'gold' | 'mint'
  className?: string
  label?: string
}

export function ProgressBar({ value, tone = 'gold', className, label }: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, value))

  return (
    <div
      className={cn(
        'progressbar-track h-1.5 w-full overflow-hidden rounded-full bg-[#1b2331]',
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-label={label}
    >
      <div
        className={cn(
          'progressbar-fill h-full rounded-full transition-[width] duration-700 ease-out',
          tone === 'gold'
            ? 'bg-gradient-to-r from-[#c9a94e] to-gold'
            : 'bg-gradient-to-r from-[#5fbf9b] to-mint',
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
