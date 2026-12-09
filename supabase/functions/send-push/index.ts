import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
const VAPID_SUBJECT =
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:hola@verano.app'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
}

interface PushNotification {
  title: string
  body: string
  url: string
  excludeUser?: string
}

interface PushSubscriptionRow {
  user_name?: string | null
  endpoint?: string | null
  p256dh?: string | null
  auth?: string | null
}

type JsonObject = Record<string, unknown>

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeName(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase()
}

/**
 * Acepta dos formatos:
 * 1. Llamada directa desde la app: { title, body, url, excludeUser }.
 * 2. Database Webhook de Supabase: { type, table, record, ... }.
 */
function buildNotification(body: JsonObject): PushNotification {
  const directTitle = readString(body.title)
  const directBody = readString(body.body)

  if (directTitle || directBody) {
    return {
      title: directTitle || 'verano.',
      body: directBody || 'Hay novedades en la app.',
      url: readString(body.url) || '/misiones',
      excludeUser: readString(body.excludeUser) || undefined,
    }
  }

  const record =
    body.record && typeof body.record === 'object' && !Array.isArray(body.record)
      ? (body.record as JsonObject)
      : null
  const table = readString(body.table)

  if (record && table === 'mission_proposals') {
    return {
      title: 'Nueva propuesta para votar',
      body: readString(record.title) || 'Hay una propuesta nueva en verano.',
      url: '/misiones',
    }
  }

  if (record && table === 'missions') {
    return {
      title: 'Nueva misión en verano.',
      body: readString(record.title) || 'Hay una misión nueva para el grupo.',
      url: '/misiones',
    }
  }

  return {
    title: 'verano.',
    body: 'Hay novedades en la app.',
    url: '/misiones',
  }
}

function statusCodeFromError(error: unknown): number {
  if (!error || typeof error !== 'object') return 0

  const statusCode = (error as { statusCode?: unknown }).statusCode
  return typeof statusCode === 'number' ? statusCode : 0
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Método no permitido.' }, 405)
  }

  if (
    !VAPID_PUBLIC_KEY ||
    !VAPID_PRIVATE_KEY ||
    !SUPABASE_URL ||
    !SUPABASE_SERVICE_ROLE_KEY
  ) {
    return json(
      {
        ok: false,
        error:
          'Faltan secrets de la Edge Function: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.',
      },
      500,
    )
  }

  let body: JsonObject

  try {
    const parsed = await request.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return json({ ok: false, error: 'El cuerpo debe ser un objeto JSON.' }, 400)
    }
    body = parsed as JsonObject
  } catch {
    return json({ ok: false, error: 'JSON inválido.' }, 400)
  }

  const notification = buildNotification(body)
  const excluded = normalizeName(notification.excludeUser)
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  })

  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('user_name, endpoint, p256dh, auth')

  if (error) {
    return json(
      {
        ok: false,
        error: `No pudimos leer push_subscriptions: ${error.message}`,
      },
      500,
    )
  }

  const subscriptions = ((data ?? []) as PushSubscriptionRow[]).filter(
    (row) =>
      Boolean(row.endpoint && row.p256dh && row.auth) &&
      (!excluded || normalizeName(row.user_name) !== excluded),
  )

  const payload = JSON.stringify({
    title: notification.title,
    body: notification.body,
    url: notification.url,
  })

  let sent = 0
  let removed = 0
  let failed = 0
  const errors: string[] = []

  await Promise.all(
    subscriptions.map(async (row) => {
      const endpoint = row.endpoint as string
      const p256dh = row.p256dh as string
      const auth = row.auth as string

      try {
        await webpush.sendNotification(
          { endpoint, keys: { p256dh, auth } },
          payload,
          { TTL: 60 * 60 * 24 },
        )
        sent += 1
      } catch (sendError) {
        const statusCode = statusCodeFromError(sendError)

        if (statusCode === 404 || statusCode === 410) {
          const { error: deleteError } = await supabase
            .from('push_subscriptions')
            .delete()
            .eq('endpoint', endpoint)

          if (deleteError) {
            failed += 1
            errors.push(deleteError.message)
          } else {
            removed += 1
          }
        } else {
          failed += 1
          errors.push(
            sendError instanceof Error
              ? sendError.message
              : 'Error desconocido al enviar el push.',
          )
        }
      }
    }),
  )

  return json({
    ok: true,
    sent,
    removed,
    failed,
    total: subscriptions.length,
    errors: errors.slice(0, 8),
  })
})
