import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'

const FADE_OUT_MS = 300
const TOUCH_CLICK_GUARD_MS = 500

export function IntroVideoOverlay() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const lastTouchAt = useRef(0)
  const [visible, setVisible] = useState(true)
  const [leaving, setLeaving] = useState(false)
  const [audioBlocked, setAudioBlocked] = useState(false)

  const dismiss = useCallback(() => {
    setLeaving(true)
  }, [])

  const activateSound = useCallback(async () => {
    const video = videoRef.current
    if (!video) return

    video.muted = false
    video.volume = 1

    try {
      await video.play()
      setAudioBlocked(false)
    } catch {
      video.muted = true
      setAudioBlocked(true)
      void video.play().catch(() => {
        // Si el navegador también bloquea el video silenciado, la intro
        // puede saltarse con el botón "Saltar".
      })
    }
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let cancelled = false

    async function startVideo(element: HTMLVideoElement) {
      element.muted = false
      element.volume = 1

      try {
        await element.play()
        if (!cancelled) setAudioBlocked(false)
      } catch {
        if (cancelled) return

        element.muted = true
        setAudioBlocked(true)

        try {
          await element.play()
        } catch {
          // La intro sigue teniendo el botón "Saltar" para no bloquear el login.
        }
      }
    }

    void startVideo(video)

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!leaving) return

    const timeout = window.setTimeout(() => setVisible(false), FADE_OUT_MS)
    return () => window.clearTimeout(timeout)
  }, [leaving])

  const handleSurfacePress = useCallback(() => {
    if (leaving) return

    if (audioBlocked) {
      void activateSound()
      return
    }

    dismiss()
  }, [activateSound, audioBlocked, dismiss, leaving])

  const handleTouchStart = useCallback(() => {
    lastTouchAt.current = Date.now()
    handleSurfacePress()
  }, [handleSurfacePress])

  const handleClick = useCallback(() => {
    if (Date.now() - lastTouchAt.current < TOUCH_CLICK_GUARD_MS) return
    handleSurfacePress()
  }, [handleSurfacePress])

  useEffect(() => {
    if (!visible) return

    const handleKeyDown = (event: KeyboardEvent) => {
      const shouldDismiss =
        event.key === 'Escape' ||
        event.key === 'Enter' ||
        event.key === ' ' ||
        event.code === 'Space'

      if (!shouldDismiss) return

      event.preventDefault()
      dismiss()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [dismiss, visible])

  if (!visible) return null

  return (
    <div
      className={cn(
        'fixed inset-0 z-[9999] flex cursor-pointer select-none items-center justify-center bg-black transition-opacity duration-300',
        leaving ? 'opacity-0' : 'opacity-100',
      )}
      role="dialog"
      aria-modal="true"
      aria-label="Introducción"
      onClick={handleClick}
      onTouchStart={handleTouchStart}
    >
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        src="/intro-gta6.mp4"
        autoPlay
        playsInline
        preload="auto"
        onEnded={dismiss}
        onError={dismiss}
      />

      {audioBlocked ? (
        <div className="absolute inset-x-0 bottom-7 flex flex-col items-center gap-2">
          <p className="pointer-events-none text-center text-xs font-medium uppercase tracking-[0.28em] text-white/35">
            Toca para activar sonido
          </p>
          <button
            type="button"
            className="pointer-events-auto rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.22em] text-white/50 backdrop-blur-sm transition hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            onClick={(event) => {
              event.stopPropagation()
              dismiss()
            }}
            onTouchStart={(event) => {
              event.stopPropagation()
              dismiss()
            }}
          >
            Saltar
          </button>
        </div>
      ) : (
        <p className="pointer-events-none absolute bottom-7 inset-x-0 text-center text-xs font-medium uppercase tracking-[0.28em] text-white/35">
          Toca para saltar
        </p>
      )}
    </div>
  )
}
