import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Sparkles,
  Star,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import { cn } from '../lib/cn'

const TOAST_DURATION = 6000

export type ToastKind = 'achievement' | 'mission' | 'notice'
export type ToastTone = 'success' | 'error' | 'info'

export interface ToastOptions {
  title: string
  xp: number
  points?: number
  /** Nombre del integrante que recibe la recompensa, si aplica. */
  recipientName?: string
}

interface RewardToastItem extends ToastOptions {
  id: string
  kind: 'achievement' | 'mission'
}

interface NoticeToastItem {
  id: string
  kind: 'notice'
  message: string
  tone: ToastTone
}

type ToastItem = RewardToastItem | NoticeToastItem

interface ToastContextValue {
  showAchievementToast: (options: ToastOptions) => void
  showMissionToast: (options: ToastOptions) => void
  showNotice: (message: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

function newToastId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `toast-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef(new Map<string, number>())

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id)
    if (timer !== undefined) window.clearTimeout(timer)
    timers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (kind: 'achievement' | 'mission', options: ToastOptions) => {
      const id = newToastId()
      setToasts((current) => [...current, { ...options, id, kind }].slice(-3))

      const timer = window.setTimeout(() => dismiss(id), TOAST_DURATION)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  const showAchievementToast = useCallback(
    (options: ToastOptions) => pushToast('achievement', options),
    [pushToast],
  )

  const showMissionToast = useCallback(
    (options: ToastOptions) => pushToast('mission', options),
    [pushToast],
  )

  const showNotice = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = newToastId()
      setToasts((current) => [
        ...current,
        { id, kind: 'notice' as const, message, tone },
      ].slice(-3))

      const timer = window.setTimeout(() => dismiss(id), TOAST_DURATION)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  const value = useMemo<ToastContextValue>(
    () => ({ showAchievementToast, showMissionToast, showNotice }),
    [showAchievementToast, showMissionToast, showNotice],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-3 top-3 z-[120] flex w-[calc(100vw-1.5rem)] max-w-[376px] flex-col gap-2 sm:right-6 sm:top-6"
      >
        {toasts.map((toast) => {
          if (toast.kind === 'notice') {
            const tone = toast.tone
            const Icon =
              tone === 'error'
                ? AlertCircle
                : tone === 'info'
                  ? Info
                  : CheckCircle2
            const toneClass =
              tone === 'error'
                ? 'border-[#6b3330] bg-[#241715]/95 text-[#e2a297]'
                : tone === 'info'
                  ? 'border-gold/30 bg-[#111622]/95 text-gold'
                  : 'border-mint/30 bg-[#111622]/95 text-mint'
            const lineClass =
              tone === 'error'
                ? 'via-[#e2a297]/70'
                : tone === 'info'
                  ? 'via-gold/70'
                  : 'via-mint/70'

            return (
              <div
                key={toast.id}
                role="status"
                className={cn(
                  'pointer-events-auto relative overflow-hidden rounded-2xl border p-4 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl animate-toast-in',
                  toneClass,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent',
                    lineClass,
                  )}
                />

                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                    <Icon size={19} strokeWidth={1.7} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-[9.5px] font-semibold tracking-[0.16em] opacity-80">
                      MISIONES POR VOTAR
                    </p>
                    <p className="mt-1 text-[12.5px] font-semibold leading-snug text-white">
                      {toast.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => dismiss(toast.id)}
                    aria-label="Cerrar notificación"
                    className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )
          }

          const isMission = toast.kind === 'mission'
          const Icon = isMission ? Sparkles : Trophy

          return (
            <div
              key={toast.id}
              role="status"
              className="pointer-events-auto relative overflow-hidden rounded-2xl border border-warmLine/80 bg-[#111622]/95 p-4 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(229,193,88,0.06)] backdrop-blur-xl animate-toast-in"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent"
              />

              <div className="flex items-start gap-3">
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/[0.08] text-gold shadow-[0_0_24px_-8px_rgba(229,193,88,0.55)]">
                  <Icon size={19} strokeWidth={1.7} />
                  {isMission && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-gold shadow-[0_0_10px_rgba(229,193,88,0.9)]" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-[9.5px] font-semibold tracking-[0.16em] text-gold">
                    {isMission ? '¡MISIÓN COMPLETADA!' : '¡LOGRO CONSEGUIDO!'}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-white">
                    {toast.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {toast.recipientName && (
                      <span className="text-[10px] text-muted">Para {toast.recipientName}</span>
                    )}
                    {typeof toast.points === 'number' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-gold/20 bg-gold/[0.06] px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                        <Star size={9} strokeWidth={2} />
                        +{toast.points} pts
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-gold/20 bg-gold/[0.06] px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                      <Zap size={9} strokeWidth={2} />
                      +{toast.xp} XP
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Cerrar notificación"
                  className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast debe usarse dentro de <ToastProvider>.')
  return context
}
