import type { CSSProperties } from 'react'
import { Sparkles } from 'lucide-react'
import { cn } from '../../lib/cn'

const COLORS = ['#e5c158', '#f2dc98', '#84d7b6', '#ffffff', '#d99a6c']
const PARTICLE_COUNT = 44

const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, index) => {
  const angle = (index / PARTICLE_COUNT) * Math.PI * 2 + (index % 3) * 0.14
  const distance = 96 + (index % 9) * 17
  const isRound = index % 3 === 0

  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance + 56,
    rotation: 180 + ((index * 47) % 360),
    scale: 0.62 + (index % 5) * 0.12,
    delay: (index % 7) * 22,
    duration: 980 + (index % 5) * 90,
    color: COLORS[index % COLORS.length],
    width: isRound ? 6 : 4 + (index % 3),
    height: isRound ? 6 : 10 + (index % 4) * 2,
    isRound,
  }
})

/** Estallido dorado que acompaña la finalización de una misión. */
export function CelebrationBurst() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[110] overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute left-1/2 top-1/2 h-0 w-0">
        <span className="absolute left-0 top-0 h-44 w-44 animate-celebration-glow rounded-full bg-gold/20 blur-3xl" />
        <span className="absolute left-0 top-0 h-28 w-28 animate-celebration-ring rounded-full border border-gold/50" />
        <span className="absolute left-0 top-0 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gold/40 bg-[#18150d]/95 text-gold shadow-[0_0_45px_-8px_rgba(229,193,88,0.8)] animate-soft-in">
          <Sparkles size={25} strokeWidth={1.6} />
        </span>

        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            className={cn(
              'absolute left-0 top-0 block animate-confetti-burst',
              particle.isRound ? 'rounded-full' : 'rounded-[1px]',
            )}
            style={
              {
                width: `${particle.width}px`,
                height: `${particle.height}px`,
                backgroundColor: particle.color,
                boxShadow: particle.isRound
                  ? `0 0 10px ${particle.color}`
                  : '0 1px 2px rgba(0,0,0,0.2)',
                '--confetti-x': `${particle.x}px`,
                '--confetti-y': `${particle.y}px`,
                '--confetti-rotate': `${particle.rotation}deg`,
                '--confetti-scale': `${particle.scale}`,
                animationDelay: `${particle.delay}ms`,
                animationDuration: `${particle.duration}ms`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  )
}
