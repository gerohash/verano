import { useState } from 'react'
import type { User } from '../../data/users'
import { cn } from '../../lib/cn'

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

interface AvatarProps {
  user: User
  size?: AvatarSize
  className?: string
}

const SIZES: Record<AvatarSize, string> = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-[34px] w-[34px] text-[12px]',
  md: 'h-10 w-10 text-[13px]',
  lg: 'h-[56px] w-[56px] text-[19px]',
  xl: 'h-16 w-16 text-[22px]',
  '2xl': 'h-20 w-20 text-[27px] sm:h-24 sm:w-24 sm:text-[32px]',
}

export function Avatar({ user, size = 'md', className }: AvatarProps) {
  const [broken, setBroken] = useState(false)

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-gradient-to-br font-semibold text-gold-soft ring-1 ring-white/10',
        user.accent,
        SIZES[size],
        className,
      )}
    >
      {user.avatarUrl && !broken ? (
        <img
          src={user.avatarUrl}
          alt={user.name}
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{user.name.charAt(0)}</span>
      )}
    </span>
  )
}
