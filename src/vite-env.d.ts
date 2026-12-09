/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** Clave pública VAPID para suscribir este dispositivo a Web Push. */
  readonly VITE_VAPID_PUBLIC_KEY?: string
  /** Dominio interno usado para mapear los perfiles a emails de Supabase Auth. */
  readonly VITE_AUTH_EMAIL_DOMAIN?: string
  readonly VITE_AUTH_EMAIL_GERO?: string
  readonly VITE_AUTH_EMAIL_TOMI?: string
  readonly VITE_AUTH_EMAIL_NICO?: string
  readonly VITE_AUTH_EMAIL_MATEO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
