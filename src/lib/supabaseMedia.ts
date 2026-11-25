import { requireSupabase, supabase } from './supabase'

const BUCKET = 'archive'
const SIGNED_URL_TTL = 60 * 60 * 24 * 7

export const ALLOWED_MEDIA_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const

const ALLOWED_MEDIA_TYPE_SET = new Set<string>(ALLOWED_MEDIA_TYPES)

export function isAllowedMediaType(type: string): boolean {
  return ALLOWED_MEDIA_TYPE_SET.has(type)
}

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function safeFileName(name: string): string {
  const cleaned = name
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(-120)

  return cleaned || 'archivo'
}

export function isStoragePath(value: string | null | undefined): value is string {
  return Boolean(value) && !/^(https?:|data:|blob:|\/)/.test(value!)
}

/** Descarga un archivo al bucket privado `archive` y devuelve su ruta interna. */
export async function uploadMedia(file: File, folder: string): Promise<string> {
  const client = requireSupabase()
  const contentType = file.type || 'application/octet-stream'

  if (!isAllowedMediaType(contentType)) {
    throw new Error(
      'Formato no soportado. Usá JPG, PNG, WebP, GIF, MP4, WebM o MOV.',
    )
  }
  const path = `${folder.replace(/^\/+|\/+$/g, '')}/${randomId()}-${safeFileName(file.name)}`

  const { error } = await client.storage.from(BUCKET).upload(path, file, {
    contentType,
    upsert: false,
  })

  if (error) throw new Error(error.message)

  return path
}

/**
 * Convierte una ruta del bucket en una URL firmada.
 * Las URLs externas, data URLs y rutas públicas (`/gero.jpg`) se devuelven tal cual.
 */
export async function resolveMediaUrl(
  value: string | null | undefined,
): Promise<string | undefined> {
  if (!value) return undefined
  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('data:') ||
    value.startsWith('/') ||
    value.startsWith('blob:')
  ) {
    return value
  }
  if (!supabase) return undefined

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(value, SIGNED_URL_TTL)

  if (error) return undefined
  return data.signedUrl
}

export async function createSignedDownloadUrl(
  storagePath: string | null | undefined,
  fileName?: string,
): Promise<string | null> {
  if (!storagePath || !supabase) return null

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL, {
      download: fileName || true,
    })

  if (error) return null
  return data.signedUrl
}
