import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import {
  getPushDeviceState,
  iosNeedsInstallForPush,
  isPushSupported,
  sendLocalTestNotification,
  subscribeToPush,
  subscribeToPushState,
  type PushDeviceState,
} from '../../lib/pushNotifications'

interface PushNotificationsButtonProps {
  className?: string
}

function initialState(): PushDeviceState {
  const supported = isPushSupported()

  return {
    supported,
    permission:
      supported && typeof Notification !== 'undefined'
        ? Notification.permission
        : 'unsupported',
    subscribed: false,
    endpoint: null,
    iosNeedsInstall: iosNeedsInstallForPush(),
  }
}

/**
 * Activa Web Push en este dispositivo y muestra el estado de la suscripción.
 * Se puede usar tanto en la barra lateral como en Inicio.
 */
export function PushNotificationsButton({
  className,
}: PushNotificationsButtonProps) {
  const { user } = useAuth()
  const { showNotice } = useToast()
  const [state, setState] = useState<PushDeviceState>(initialState)
  const [busy, setBusy] = useState(false)

  const refreshState = useCallback(async () => {
    try {
      setState(await getPushDeviceState())
    } catch {
      // Si el navegador no deja consultar la suscripción, mantenemos el estado actual.
    }
  }, [])

  useEffect(() => {
    void refreshState()

    const unsubscribe = subscribeToPushState(() => void refreshState())
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refreshState()
    }

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [refreshState])

  async function handleActivate(forceRecreate = false) {
    if (!user) {
      showNotice('Iniciá sesión para activar las notificaciones.', 'error')
      return
    }

    setBusy(true)

    try {
      await subscribeToPush(user.name, { forceRecreate })
      await refreshState()
      showNotice(
        forceRecreate
          ? 'Suscripción actualizada en este dispositivo.'
          : 'Notificaciones activadas en este dispositivo.',
        'success',
      )
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : 'No pudimos activar las notificaciones.',
        'error',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleTest() {
    setBusy(true)

    try {
      await sendLocalTestNotification()
      showNotice('Notificación de prueba enviada.', 'success')
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : 'No pudimos mostrar la notificación de prueba.',
        'error',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      {state.iosNeedsInstall ? (
        <div className="rounded-lg border border-gold/20 bg-gold/[0.05] px-3 py-2.5 text-[10.5px] leading-relaxed text-gold-soft/90">
          <span className="font-semibold text-gold">Notificaciones en iPhone:</span>{' '}
          tocá <span className="font-semibold text-white">Compartir → Agregar a inicio</span>{' '}
          y abrí la app desde ahí.
        </div>
      ) : !state.supported ? (
        <p className="rounded-lg border border-line bg-[#0b101b] px-3 py-2.5 text-[10.5px] leading-relaxed text-muted">
          Este navegador no soporta notificaciones push.
        </p>
      ) : state.subscribed ? (
        <>
          <button
            type="button"
            onClick={() => void handleTest()}
            disabled={busy}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-mint/25 bg-mint/[0.06] px-3 text-[11.5px] font-semibold text-mint transition hover:border-mint/45 hover:bg-mint/[0.1] disabled:cursor-wait disabled:opacity-60"
          >
            <span aria-hidden="true">🔔</span>
            {busy ? 'Enviando…' : 'Notificaciones activas'}
          </button>
          <button
            type="button"
            onClick={() => void handleActivate(true)}
            disabled={busy}
            className="block w-full text-center text-[10px] font-medium text-muted transition hover:text-gold disabled:cursor-wait disabled:opacity-60"
          >
            Re-suscribir este dispositivo
          </button>
        </>
      ) : state.permission === 'denied' ? (
        <p className="rounded-lg border border-red-400/20 bg-red-400/[0.05] px-3 py-2.5 text-[10.5px] leading-relaxed text-red-200/80">
          Las notificaciones están bloqueadas. Habilitalas desde los ajustes del
          navegador o del sistema.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => void handleActivate(false)}
          disabled={busy}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-gold/25 bg-gold/[0.05] px-3 text-[11.5px] font-semibold text-gold transition hover:border-gold/45 hover:bg-gold/[0.1] disabled:cursor-wait disabled:opacity-60"
        >
          <span aria-hidden="true">🔔</span>
          {busy ? 'Activando…' : 'Activar notificaciones'}
        </button>
      )}
    </div>
  )
}
