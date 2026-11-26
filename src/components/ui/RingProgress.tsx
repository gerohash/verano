interface RingProgressProps {
  percent: number
  size?: number
  stroke?: number
}

export function RingProgress({ percent, size = 104, stroke = 8 }: RingProgressProps) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const safePercent = Math.min(100, Math.max(0, percent))
  const offset = circumference - (safePercent / 100) * circumference

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-line"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-gold transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-white">{safePercent}%</span>
        <span className="mt-1 text-[8.5px] uppercase tracking-[0.12em] text-muted">del objetivo</span>
      </div>
    </div>
  )
}
