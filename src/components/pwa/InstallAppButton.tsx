import { useEffect, useState } from 'react'
import { Share2, X } from 'lucide-react'
import {
  clearInstallPrompt,
  getInstallPrompt,
  subscribeInstallPrompt,
  type BeforeInstallPromptEvent,
} from '../../lib/pwaInstall'
import { ModalShell } from '../ui/ModalShell'

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false

  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false

  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

/** Botón discreto para instalar la PWA desde Android/Chrome o iPhone/Safari. */
export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(getInstallPrompt)
  const [standalone, setStandalone] = useState(isStandaloneMode)
  const [installed, setInstalled] = useState(false)
  const [iosHelpOpen, setIosHelpOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const ios = isIosDevice()

  useEffect(() => {
    const unsubscribe = subscribeInstallPrompt(setInstallPrompt)

    const media = window.matchMedia('(display-mode: standalone)')
    const onDisplayModeChange = () => setStandalone(isStandaloneMode())
    media.addEventListener('change', onDisplayModeChange)

    const onInstalled = () => {
      setInstalled(true)
      setStandalone(true)
      setInstallPrompt(null)
      setIosHelpOpen(false)
    }
    window.addEventListener('appinstalled', onInstalled)

    return () => {
      unsubscribe()
      media.removeEventListener('change', onDisplayModeChange)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function handleInstall() {
    if (installPrompt) {
      setBusy(true)
      try {
        await installPrompt.prompt()
        await installPrompt.userChoice
        clearInstallPrompt()
      } catch {
        clearInstallPrompt()
      } finally {
        setBusy(false)
      }
      return
    }

    if (ios) setIosHelpOpen(true)
  }

  if (standalone || installed || (!installPrompt && !ios)) return null

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstall()}
        disabled={busy}
        className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-gold/25 bg-gold/[0.05] px-3 text-[11.5px] font-semibold text-gold transition hover:border-gold/45 hover:bg-gold/[0.1] disabled:cursor-wait disabled:opacity-60"
      >
        <span aria-hidden="true">📲</span>
        {busy ? 'Preparando…' : 'Instalar App'}
      </button>

      <ModalShell
        open={iosHelpOpen}
        onClose={() => setIosHelpOpen(false)}
        labelledBy="ios-install-title"
        className="max-w-sm overflow-hidden"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/30 bg-gold/[0.08] text-gold">
                <Share2 size={17} strokeWidth={1.8} />
              </span>
              <div>
                <p className="eyebrow text-gold/80">iPhone / iPad</p>
                <h2
                  id="ios-install-title"
                  className="mt-0.5 text-[17px] font-semibold text-white"
                >
                  Instalar en iPhone
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIosHelpOpen(false)}
              aria-label="Cerrar"
              className="icon-btn -mr-1 -mt-1 shrink-0"
            >
              <X size={17} />
            </button>
          </div>

          <p className="mt-4 text-[12px] leading-relaxed text-fog">
            Para instalar en iPhone: tocá el botón Compartir de Safari (abajo al
            centro) y elegí{' '}
            <span className="font-semibold text-white">“Agregar a inicio”</span>.
          </p>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setIosHelpOpen(false)}
              className="btn-gold h-9 px-4 text-[12px]"
            >
              Entendido
            </button>
          </div>
        </div>
      </ModalShell>
    </>
  )
}
