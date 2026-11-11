import type { Mission, MissionCategory } from '../../data/missions'
import { cn } from '../../lib/cn'
import { MissionGlyph } from './MissionGlyph'

const COVERS: Record<MissionCategory, { base: string; glow: string; icon: string }> = {
  Cultura: { base: 'bg-[#131b29]', glow: 'bg-gold/10', icon: 'text-gold' },
  Deportes: { base: 'bg-[#0f1f21]', glow: 'bg-mint/10', icon: 'text-mint' },
  Dinero: { base: 'bg-[#1b1a12]', glow: 'bg-gold/10', icon: 'text-gold' },
  Aventuras: { base: 'bg-[#1d1711]', glow: 'bg-[#d99a6c]/10', icon: 'text-[#d99a6c]' },
}

/**
 * Portada de la tarjeta. Mientras no haya una imagen subida,
 * se muestra un placeholder oscuro con el acento de la categoría.
 */
export function MissionCover({ mission }: { mission: Mission }) {
  const palette = COVERS[mission.category]

  return (
    <div className="absolute inset-0">
      {mission.coverUrl ? (
        <img
          src={mission.coverUrl}
          alt=""
          className="h-full w-full object-cover opacity-80 brightness-[0.62] saturate-[0.85]"
        />
      ) : (
        <div className={cn('absolute inset-0', palette.base)}>
          <div
            className={cn(
              'absolute -right-10 -top-16 h-44 w-44 rounded-full blur-3xl',
              palette.glow,
            )}
          />
          <MissionGlyph
            icon={mission.icon}
            size={128}
            strokeWidth={1}
            className={cn('absolute -bottom-9 right-3 opacity-[0.08]', palette.icon)}
          />
          <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.035),transparent_55%)]" />
        </div>
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,15,25,0.08)_0%,rgba(11,15,25,0.2)_55%,rgba(17,22,34,0.88)_100%)]" />
    </div>
  )
}
