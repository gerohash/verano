import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import {
  getPushDeviceState,
  iosNeedsInstallForPush,
  isPushSupported,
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
 * Botón para activar Web Push en este dispositivo.
 * Se oculta por completo cuando ya está suscrito o el navegador ya dio permiso.
 */
export function PushNotificationsButton({
  className,
}: PushNotificationsButtonProps) {
  const { user } = useAuth()
  const { showNotice } = useToast()
  const [state, setState] = useState<PushDeviceState>(initialState)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)

  const refreshState = useCallback(async () => {
    try {
      setState(await getPushDeviceState())
    } catch {
      // Si el navegador no deja consultar la suscripción, mantenemos el estado actual.
    } finally {
      setReady(true)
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

  async function handleActivate() {
    if (!user) {
      showNotice('Iniciá sesión para activar las notificaciones.', 'error')
      return
    }

    setBusy(true)

    try {
      await subscribeToPush(user.name)
      await refreshState()
      showNotice('Notificaciones activadas en este dispositivo.', 'success')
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

  // Evitamos el parpadeo del botón mientras se consulta la suscripción actual.
  if (!ready) return null

  // Ya está activo en este dispositivo: no ocupa espacio en la sidebar.
  if (state.subscribed || state.permission === 'granted') return null

  if (state.iosNeedsInstall) {
    return (
      <div
        className={cn(
          'rounded-lg border border-gold/20 bg-gold/[0.05] px-3 py-2.5 text-[10.5px] leading-relaxed text-gold-soft/90',
          className,
        )}
      >
        <span className="font-semibold text-gold">Notificaciones en iPhone:</span>{' '}
        tocá <span className="font-semibold text-white">Compartir → Agregar a inicio</span>{' '}
        y abrí la app desde ahí.
      </div>
    )
  }

  if (!state.supported) return null

  if (state.permission === 'denied') {
    return (
      <p
        className={cn(
          'rounded-lg border border-red-400/20 bg-red-400/[0.05] px-3 py-2.5 text-[10.5px] leading-relaxed text-red-200/80',
          className,
        )}
      >
        Las notificaciones están bloqueadas. Habilitalas desde los ajustes del
        navegador o del sistema.
      </p>
    )
  }

  return (
    <button
      type="button"
      onClick={() => void handleActivate()}
      disabled={busy}
      className={cn(
        'inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-gold/25 bg-gold/[0.05] px-3 text-[11.5px] font-semibold text-gold transition hover:border-gold/45 hover:bg-gold/[0.1] disabled:cursor-wait disabled:opacity-60',
        className,
      )}
    >
      <span aria-hidden="true">🔔</span>
      {busy ? 'Activando…' : 'Activar notificaciones'}
    </button>
  )
}
