import { supabase } from './supabase'

const PUSH_SUBSCRIPTIONS_TABLE = 'push_subscriptions'
const PUSH_STATE_CHANGED_EVENT = 'verano:push-state-changed'
const IMAGE_PATH = '/pwa-192x192.png'

export interface PushDeviceState {
  supported: boolean
  permission: NotificationPermission | 'unsupported'
  subscribed: boolean
  endpoint: string | null
  /** En iPhone/iPad hay que instalar la PWA antes de poder recibir push. */
  iosNeedsInstall: boolean
}

export interface SendPushPayload {
  title: string
  body: string
  url?: string
  /** Nombre del integrante que no debe recibir el aviso (normalmente, quien lo genera). */
  excludeUser?: string
}

export interface SendPushResult {
  ok?: boolean
  sent?: number
  removed?: number
  failed?: number
  total?: number
  error?: string
}

interface PushSubscriptionRow {
  user_name: string
  endpoint: string
  p256dh: string
  auth: string
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  )
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false

  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false

  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** iOS solo permite Web Push cuando la app se abrió desde la pantalla de inicio. */
export function iosNeedsInstallForPush(): boolean {
  return isIosDevice() && !isStandaloneMode()
}

function getVapidPublicKey(): string {
  return import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() ?? ''
}

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const output = new Uint8Array(buffer)

  for (let index = 0; index < rawData.length; index += 1) {
    output[index] = rawData.charCodeAt(index)
  }

  return buffer
}

async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Este navegador no soporta service workers.')
  }

  const existing = await navigator.serviceWorker.getRegistration('/')
  if (!existing) {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  }

  return navigator.serviceWorker.ready
}

/** Devuelve la suscripción push actual sin crearla ni pedir permisos. */
export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null

  const registration = await navigator.serviceWorker.getRegistration('/')
  if (!registration) return null

  return registration.pushManager.getSubscription()
}

export async function getPushDeviceState(): Promise<PushDeviceState> {
  const supported = isPushSupported()

  if (!supported) {
    return {
      supported: false,
      permission: 'unsupported',
      subscribed: false,
      endpoint: null,
      iosNeedsInstall: iosNeedsInstallForPush(),
    }
  }

  const subscription = await getExistingPushSubscription().catch(() => null)

  return {
    supported: true,
    permission: Notification.permission,
    subscribed: Boolean(subscription),
    endpoint: subscription?.endpoint ?? null,
    iosNeedsInstall: iosNeedsInstallForPush(),
  }
}

export async function requestPushPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    throw new Error('Este navegador no soporta notificaciones.')
  }

  if (Notification.permission === 'granted') return 'granted'

  if (Notification.permission === 'denied') {
    throw new Error(
      'Las notificaciones están bloqueadas. Habilitalas desde los ajustes del navegador o del sistema.',
    )
  }

  return Notification.requestPermission()
}

async function savePushSubscription(row: PushSubscriptionRow): Promise<void> {
  if (!supabase) {
    throw new Error(
      'Supabase no está configurado. Revisá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.',
    )
  }

  const { error } = await supabase
    .from(PUSH_SUBSCRIPTIONS_TABLE)
    .upsert(row, { onConflict: 'endpoint' })

  if (!error) return

  const message = error.message.toLowerCase()
  const missingUniqueConstraint =
    error.code === '42P10' ||
    message.includes('no unique') ||
    message.includes('on conflict')

  if (!missingUniqueConstraint) {
    throw new Error(`No pudimos guardar la suscripción: ${error.message}`)
  }

  // Compatibilidad con tablas creadas sin UNIQUE(endpoint): actualizamos o insertamos.
  const { data: existing, error: findError } = await supabase
    .from(PUSH_SUBSCRIPTIONS_TABLE)
    .select('endpoint')
    .eq('endpoint', row.endpoint)
    .maybeSingle()

  if (findError) {
    throw new Error(`No pudimos revisar la suscripción: ${findError.message}`)
  }

  const { error: saveError } = existing
    ? await supabase
        .from(PUSH_SUBSCRIPTIONS_TABLE)
        .update(row)
        .eq('endpoint', row.endpoint)
    : await supabase.from(PUSH_SUBSCRIPTIONS_TABLE).insert(row)

  if (saveError) {
    throw new Error(`No pudimos guardar la suscripción: ${saveError.message}`)
  }
}

/**
 * Pide permiso, crea/reutiliza la suscripción push del dispositivo y la guarda
 * en `public.push_subscriptions` usando el endpoint como identificador único.
 */
export async function subscribeToPush(
  userName: string,
  options: { forceRecreate?: boolean } = {},
): Promise<PushSubscription> {
  if (!isPushSupported()) {
    throw new Error('Este navegador no soporta notificaciones push.')
  }

  if (iosNeedsInstallForPush()) {
    throw new Error(
      'En iPhone o iPad, primero tocá Compartir → Agregar a inicio y abrí la app desde ahí.',
    )
  }

  const vapidPublicKey = getVapidPublicKey()
  if (!vapidPublicKey) {
    throw new Error(
      'Falta VITE_VAPID_PUBLIC_KEY. Configurá la clave pública VAPID para activar las notificaciones.',
    )
  }

  const permission = await requestPushPermission()
  if (permission !== 'granted') {
    throw new Error('No diste permiso para mostrar notificaciones.')
  }

  const registration = await getServiceWorkerRegistration()
  let subscription = await registration.pushManager.getSubscription()

  if (subscription && options.forceRecreate) {
    await subscription.unsubscribe().catch(() => undefined)
    subscription = null
  }

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    })
  }

  const keys = subscription.toJSON().keys
  if (!keys?.p256dh || !keys.auth) {
    throw new Error('El navegador no devolvió las claves de la suscripción.')
  }

  await savePushSubscription({
    user_name: userName.trim(),
    endpoint: subscription.endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
  })

  notifyPushStateChanged()
  return subscription
}

/** Muestra una notificación local para comprobar que el permiso y el SW funcionan. */
export async function sendLocalTestNotification(): Promise<void> {
  if (!isPushSupported()) {
    throw new Error('Este navegador no soporta notificaciones.')
  }

  if (Notification.permission !== 'granted') {
    throw new Error('Primero activá las notificaciones en este dispositivo.')
  }

  const registration = await getServiceWorkerRegistration()
  await registration.showNotification('verano. · Notificaciones activas', {
    body: 'Este dispositivo ya puede recibir avisos de misiones y votaciones.',
    icon: IMAGE_PATH,
    badge: IMAGE_PATH,
    data: { url: '/' },
  })
}

/** Invoca la Edge Function `send-push` para avisar a los demás dispositivos. */
export async function sendPushNotification(
  payload: SendPushPayload,
): Promise<SendPushResult> {
  if (!supabase) {
    throw new Error(
      'Supabase no está configurado. Revisá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.',
    )
  }

  const title = payload.title.trim()
  const body = payload.body.trim()

  if (!title || !body) {
    throw new Error('El aviso necesita título y mensaje.')
  }

  const { data, error } = await supabase.functions.invoke<SendPushResult>(
    'send-push',
    {
      body: {
        title,
        body,
        url: payload.url?.trim() || '/misiones',
        excludeUser: payload.excludeUser?.trim() || undefined,
      },
    },
  )

  if (error) {
    throw new Error(
      error.message ||
        'No pudimos enviar las notificaciones. Revisá que la Edge Function send-push esté desplegada.',
    )
  }

  return data ?? {}
}

export function notifyPushStateChanged(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(PUSH_STATE_CHANGED_EVENT))
}

export function subscribeToPushState(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined

  window.addEventListener(PUSH_STATE_CHANGED_EVENT, listener)
  return () => window.removeEventListener(PUSH_STATE_CHANGED_EVENT, listener)
}
