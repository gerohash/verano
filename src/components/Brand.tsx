import { Link } from 'react-router-dom'
import { cn } from '../lib/cn'
import { SunMark } from './SunMark'

interface BrandProps {
  to?: string
  className?: string
  compact?: boolean
}

export function Brand({ to, className, compact = false }: BrandProps) {
  const content = (
    <>
      <SunMark className="text-gold" size={compact ? 19 : 23} strokeWidth={1.25} />
      <span
        className={cn(
          'font-brand leading-none tracking-[-0.015em] text-white',
          compact ? 'text-[24px]' : 'text-[27px]',
        )}
      >
        verano.
      </span>
    </>
  )

  if (to) {
    return (
      <Link to={to} className={cn('flex items-center gap-2.5', className)}>
        {content}
      </Link>
    )
  }

  return <div className={cn('flex items-center gap-2.5', className)}>{content}</div>
}
