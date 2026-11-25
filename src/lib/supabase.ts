import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * Cliente de Supabase para toda la app.
 * Si faltan las variables de entorno, se devuelve `null` y la UI muestra un
 * error de configuración en lugar de volver silenciosamente a localStorage.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!)
  : null

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase no está configurado. Revisá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local.',
    )
  }

  return supabase
}

/** Mensaje legible para errores de Supabase/PostgREST. */
export function supabaseErrorMessage(
  error: unknown,
  fallback = 'No pudimos completar la operación.',
): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''

  if (code === 'PGRST205' || code === '42P01') {
    return 'Faltan las tablas de Supabase. Ejecutá supabase/schema.sql completo en el SQL Editor.'
  }

  if (code === '42501') {
    return 'Permiso denegado por RLS. Verificá que tu perfil tenga role = admin en public.profiles.'
  }

  if (code === '23503') {
    return 'Falta una fila relacionada en Supabase (por ejemplo, el perfil del usuario). Revisá public.profiles.'
  }

  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error) return error
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message
  }
  return fallback
}
