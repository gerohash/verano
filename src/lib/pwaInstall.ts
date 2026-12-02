export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
}

type InstallPromptListener = (prompt: BeforeInstallPromptEvent | null) => void

let deferredPrompt: BeforeInstallPromptEvent | null = null
let captureStarted = false
const listeners = new Set<InstallPromptListener>()

function notify() {
  listeners.forEach((listener) => listener(deferredPrompt))
}

/**
 * Se llama una sola vez al arrancar la app para no perder el evento
 * `beforeinstallprompt`, que puede dispararse antes de abrir el menú.
 */
export function startPwaInstallCapture() {
  if (captureStarted || typeof window === 'undefined') return
  captureStarted = true

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    notify()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    notify()
  })
}

export function getInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt
}

export function clearInstallPrompt() {
  deferredPrompt = null
  notify()
}

export function subscribeInstallPrompt(listener: InstallPromptListener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
