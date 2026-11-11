interface SunMarkProps {
  className?: string
  size?: number
  strokeWidth?: number
}

export function SunMark({ className, size = 20, strokeWidth = 1.3 }: SunMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth={strokeWidth} />
      <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
        <path d="M12 2.6v2" />
        <path d="M12 19.4v2" />
        <path d="M2.6 12h2" />
        <path d="M19.4 12h2" />
        <path d="M5.35 5.35l1.4 1.4" />
        <path d="M17.25 17.25l1.4 1.4" />
        <path d="M18.65 5.35l-1.4 1.4" />
        <path d="M6.75 17.25l-1.4 1.4" />
      </g>
    </svg>
  )
}
