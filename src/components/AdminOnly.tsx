import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

/**
 * Envoltorio para todo lo que solo puede ver/editar Gero.
 * Protege los controles de edición de Misiones y Logros en la interfaz.
 * En producción, Supabase RLS debe repetir esta validación del lado del servidor.
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth()
  return isAdmin ? <>{children}</> : null
}
