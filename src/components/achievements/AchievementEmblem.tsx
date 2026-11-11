import { Lock } from 'lucide-react'
import type { Achievement } from '../../data/achievements'
import { cn } from '../../lib/cn'
import { AchievementGlyph } from './AchievementGlyph'

const HEX = 'polygon(50% 2%, 94% 26%, 94% 74%, 50% 98%, 6% 74%, 6% 26%)'

const SIZES = {
  sm: 'h-[58px] w-[50px]',
  md: 'h-[76px] w-[66px]',
  lg: 'h-[94px] w-[82px]',
} as const

interface AchievementEmblemProps {
  achievement: Pick<Achievement, 'color' | 'icon' | 'imageUrl'>
  earned: boolean
  size?: keyof typeof SIZES
  className?: string
}

/** Insignia hexagonal usada en la colección y en la vitrina del perfil. */
export function AchievementEmblem({
  achievement,
  earned,
  size = 'md',
  className,
}: AchievementEmblemProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('relative shrink-0', SIZES[size], className)}
      style={
        earned
          ? { filter: `drop-shadow(0 0 18px ${achievement.color}38)` }
          : undefined
      }
    >
      <div
        className="absolute inset-0 transition duration-300"
        style={{
          background: earned
            ? `linear-gradient(160deg, ${achievement.color}, ${achievement.color}55)`
            : '#26303f',
          clipPath: HEX,
        }}
      />
      <div
        className="absolute inset-[2px]"
        style={{
          background: earned
            ? 'linear-gradient(180deg, #18202c 0%, #0b1019 100%)'
            : '#0d121b',
          clipPath: HEX,
        }}
      />
      {earned && (
        <div
          className="absolute inset-[2px] opacity-25"
          style={{
            background: `radial-gradient(circle at 50% 16%, ${achievement.color}, transparent 62%)`,
            clipPath: HEX,
          }}
        />
      )}

      <div className="absolute inset-0 flex items-center justify-center">
        {achievement.imageUrl ? (
          <div
            className="absolute inset-[4px] overflow-hidden"
            style={{ clipPath: HEX }}
          >
            <img
              src={achievement.imageUrl}
              alt=""
              className={cn(
                'h-full w-full object-cover',
                !earned && 'opacity-45 grayscale',
              )}
            />
          </div>
        ) : (
          <span
            className={cn('relative z-10', !earned && 'text-[#5b677a] opacity-70')}
            style={earned ? { color: achievement.color } : undefined}
          >
            <AchievementGlyph
              icon={achievement.icon}
              size={size === 'lg' ? 30 : size === 'md' ? 25 : 20}
              strokeWidth={1.45}
            />
          </span>
        )}
      </div>

      {!earned && (
        <span className="absolute -bottom-0.5 -right-0.5 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-line bg-[#0b0f19] text-muted">
          <Lock size={10} strokeWidth={2} />
        </span>
      )}
    </div>
  )
}
