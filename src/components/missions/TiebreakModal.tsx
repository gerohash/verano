import { useCallback, useEffect, useRef, useState } from 'react'
import { Dices, LoaderCircle, Sparkles, X } from 'lucide-react'
import type { MissionProposal } from '../../data/missionProposals'
import { cn } from '../../lib/cn'
import { ModalShell } from '../ui/ModalShell'

type TiebreakPhase = 'idle' | 'spinning' | 'result'

interface TiebreakModalProps {
  proposal: MissionProposal | null
  onClose: () => void
  onResolve: (number: number) => Promise<void>
}

const SPIN_DURATION = 2500

export function TiebreakModal({
  proposal,
  onClose,
  onResolve,
}: TiebreakModalProps) {
  const [phase, setPhase] = useState<TiebreakPhase>('idle')
  const [displayNumber, setDisplayNumber] = useState(1)
  const [target, setTarget] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const frameRef = useRef<number | null>(null)
  const startedRef = useRef(false)
  const startSpinRef = useRef<() => void>(() => undefined)

  const cancelAnimation = useCallback(() => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }, [])

  const startSpin = useCallback(() => {
    if (!proposal || startedRef.current) return
    startedRef.current = true
    setPhase('spinning')
    setError(null)

    // Azar criptográfico uniforme: 50 números para NO y 50 para SÍ.
    const chosen =
      (window.crypto.getRandomValues(new Uint32Array(1))[0] % 100) + 1
    setTarget(chosen)

    const startedAt = performance.now()

    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / SPIN_DURATION)
      const eased = 1 - Math.pow(1 - progress, 3)

      // Tres vueltas completas y frenada exacta en el número elegido.
      const raw = 1 + eased * (300 + chosen - 1)
      const current = 1 + (raw % 100)
      setDisplayNumber(Math.max(1, Math.min(100, Math.round(current))))

      if (progress < 1) {
        frameRef.current = window.requestAnimationFrame(animate)
        return
      }

      frameRef.current = null
      setDisplayNumber(chosen)
      setPhase('result')
      setSaving(true)

      void onResolve(chosen)
        .catch((resolveError: unknown) => {
          setError(
            resolveError instanceof Error
              ? resolveError.message
              : 'No pudimos resolver el desempate.',
          )
        })
        .finally(() => setSaving(false))
    }

    frameRef.current = window.requestAnimationFrame(animate)
  }, [onResolve, proposal])

  startSpinRef.current = startSpin

  useEffect(() => {
    if (!proposal) return

    cancelAnimation()
    startedRef.current = false
    setPhase('idle')
    setDisplayNumber(1)
    setTarget(null)
    setError(null)
    setSaving(false)

    const timer = window.setTimeout(() => {
      if (!startedRef.current) startSpinRef.current()
    }, 320)

    return () => {
      window.clearTimeout(timer)
      cancelAnimation()
    }
  }, [cancelAnimation, proposal?.id])

  useEffect(() => cancelAnimation, [cancelAnimation])

  const markerLeft = 4 + ((displayNumber - 1) / 99) * 92
  const resultIsYes = target !== null && target >= 51

  return (
    <ModalShell
      open={Boolean(proposal)}
      onClose={onClose}
      labelledBy="tiebreak-title"
      className="max-w-[620px] overflow-hidden"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[90vh]">
        <header className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-5 sm:px-6">
          <div>
            <p className="eyebrow text-gold/80">Desempate 2 a 2</p>
            <h2
              id="tiebreak-title"
              className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              La suerte decide
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              Del 1 al 50 gana el NO. Del 51 al 100 gana el SÍ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="icon-btn -mr-1 -mt-1 shrink-0"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
          <div className="text-center">
            <p className="eyebrow">Número ganador</p>
            <p
              className={cn(
                'mt-2 text-[68px] font-semibold leading-none tracking-[-0.06em] transition-colors',
                phase === 'result'
                  ? resultIsYes
                    ? 'text-mint'
                    : 'text-[#e2a297]'
                  : 'text-white',
              )}
            >
              {displayNumber}
            </p>
            <p className="mt-2 text-[11px] text-muted">
              {phase === 'spinning'
                ? 'Girando la recta del 1 al 100…'
                : phase === 'result'
                  ? resultIsYes
                    ? 'Bando SÍ · 51-100'
                    : 'Bando NO · 1-50'
                  : 'Preparando el giro…'}
            </p>
          </div>

          <div className="relative mt-12 px-2 pb-1">
            <div className="relative h-5 overflow-hidden rounded-full border border-white/10 shadow-inner">
              <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#7f1d1d] via-[#ef4444] to-[#f472b6]" />
              <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-r from-[#34d399] to-[#38bdf8]" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/60" />
            </div>

            <div
              className="pointer-events-none absolute top-0 -translate-x-1/2"
              style={{ left: `${markerLeft}%` }}
            >
              <div className="h-5 w-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)]" />
              <div
                className={cn(
                  'absolute -top-8 left-1/2 -translate-x-1/2 rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-lg',
                  resultIsYes
                    ? 'border-mint/50 bg-[#0d2b23] text-mint'
                    : 'border-[#f472b6]/50 bg-[#2a111b] text-[#f9a8d4]',
                )}
              >
                {displayNumber}
              </div>
            </div>

            <div className="mt-2 flex justify-between text-[9.5px] font-medium text-muted">
              <span>1</span>
              <span>50</span>
              <span>100</span>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] font-semibold">
              <span className="text-[#f9a8d4]">NO · 1-50</span>
              <span className="text-mint">SÍ · 51-100</span>
            </div>
          </div>

          {phase === 'result' && target !== null && (
            <div
              className={cn(
                'mt-7 rounded-xl border px-4 py-4 text-center animate-soft-in',
                resultIsYes
                  ? 'border-mint/30 bg-mint/[0.07]'
                  : 'border-[#f472b6]/30 bg-[#f472b6]/[0.07]',
              )}
            >
              <p className="text-[15px] font-semibold leading-snug text-white">
                {resultIsYes
                  ? `¡Salió ${target}! Gana el SÍ — Misión añadida`
                  : `¡Salió ${target}! Gana el NO — Misión eliminada`}
              </p>
              {saving && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[10.5px] text-muted">
                  <LoaderCircle size={11} className="animate-spin" />
                  Guardando el resultado…
                </p>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-[#4a2a24] bg-[#2a1a17]/60 px-3 py-2 text-[11px] text-[#e2a297]"
            >
              {error}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-line/70 bg-[#0e1420] px-5 py-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-[10px] text-muted">
            {phase === 'spinning' ? (
              <LoaderCircle size={12} className="animate-spin" />
            ) : (
              <Dices size={12} className="text-gold" />
            )}
            {phase === 'spinning'
              ? 'Girando…'
              : phase === 'result'
                ? 'Resultado listo'
                : 'Preparando…'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'inline-flex h-10 items-center justify-center rounded-lg px-4 text-[12px] font-semibold transition',
              phase === 'result'
                ? 'btn-gold'
                : 'border border-line text-fog hover:bg-white/[0.04] hover:text-white',
            )}
          >
            {phase === 'result' ? (
              <>
                <Sparkles size={14} strokeWidth={1.9} />
                Cerrar
              </>
            ) : (
              'Cancelar'
            )}
          </button>
        </footer>
      </div>
    </ModalShell>
  )
}
