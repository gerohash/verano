import { useEffect, useState, type CSSProperties } from 'react'
import { cn } from '../../lib/cn'

const BANNERS: ReadonlyArray<{ src: string; position?: string }> = [
  { src: '/banners/banner1.jpg' },
  { src: '/banners/banner2.jpg', position: 'center 25%' },
  { src: '/banners/banner3.jpg' },
  { src: '/banners/banner4.jpg' },
  { src: '/banners/banner5.jpg' },
  { src: '/banners/banner6.jpg' },
  { src: '/banners/banner7.jpg' },
]

const ROTATION_MS = 5_000

export function HeroBanner() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return

    const timeout = window.setTimeout(() => {
      setActive((current) => (current + 1) % BANNERS.length)
    }, ROTATION_MS)

    return () => window.clearTimeout(timeout)
  }, [active, paused])

  return (
    <section
      className="group relative isolate w-full overflow-hidden rounded-2xl border border-line/80 bg-[#080412]"
      aria-label="Pantalla de inicio"
      aria-roledescription="carrusel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative h-[200px] w-full sm:h-[340px] md:h-[420px]">
        {BANNERS.map((banner, index) => (
          <img
            key={banner.src}
            src={banner.src}
            alt={`Escena de verano ${index + 1}`}
            className={cn(
              'absolute inset-0 h-full w-full animate-ken-burns object-cover object-center transition-opacity duration-[1800ms] ease-in-out motion-reduce:animate-none sm:object-[var(--banner-position)]',
              index === active ? 'opacity-100' : 'opacity-0',
            )}
            style={
              {
                '--banner-position': banner.position ?? 'center',
              } as CSSProperties
            }
            aria-hidden={index !== active}
            loading={index === 0 ? 'eager' : 'lazy'}
            draggable={false}
          />
        ))}

        <div
          className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(5,3,12,0.1)_0%,rgba(5,3,12,0.02)_40%,rgba(5,3,12,0.42)_100%)] sm:bg-[linear-gradient(180deg,rgba(5,3,12,0.16)_0%,rgba(5,3,12,0.06)_38%,rgba(5,3,12,0.62)_100%)]"
          aria-hidden="true"
        />
        <div
          className="hero-gta-tint pointer-events-none absolute inset-0 z-10 opacity-0"
          aria-hidden="true"
        />

        <p className="pointer-events-none absolute left-4 top-4 z-20 max-w-[calc(100%_-_2rem)] text-[8px] font-medium uppercase tracking-[0.32em] text-white opacity-40 sm:left-7 sm:top-7 sm:text-[9.5px] sm:tracking-[0.42em]">
          TOP VACATIONS
        </p>

        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-2 px-4 pb-3 sm:justify-end sm:px-7 sm:pb-5">
          {BANNERS.map((banner, index) => (
            <button
              key={banner.src}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Ir a la imagen ${index + 1}`}
              aria-current={index === active ? 'true' : undefined}
              className={cn(
                'h-1 rounded-full transition-all duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080412]',
                index === active
                  ? 'w-6 bg-white/70'
                  : 'w-1.5 bg-white/25 hover:bg-white/45',
              )}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
