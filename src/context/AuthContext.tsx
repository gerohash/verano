import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  getUser,
  USERS,
  withUserProgress,
  type User,
  type UserRole,
} from '../data/users'
import {
  supabase,
  supabaseErrorMessage,
} from '../lib/supabase'

const AUTH_EMAIL_DOMAIN =
  import.meta.env.VITE_AUTH_EMAIL_DOMAIN?.trim() || 'verano.local'

/** Permite usar emails reales si los usuarios ya se crearon con otro dominio. */
const AUTH_EMAIL_OVERRIDES: Record<string, string | undefined> = {
  gero: import.meta.env.VITE_AUTH_EMAIL_GERO?.trim(),
  tomi: import.meta.env.VITE_AUTH_EMAIL_TOMI?.trim(),
  nico: import.meta.env.VITE_AUTH_EMAIL_NICO?.trim(),
  mateo: import.meta.env.VITE_AUTH_EMAIL_MATEO?.trim(),
}

interface ProgressRow {
  user_id: string
  slug: string
  name: string
  role: UserRole
  avatar_url: string | null
  accent: string | null
  points: number | null
  xp_total: number | null
}

export interface LoginResult {
  ok: boolean
  error?: string
}

interface AuthContextValue {
  user: User | null
  /** Los cuatro integrantes con puntos/XP leídos de `public.user_progress`. */
  users: User[]
  isAdmin: boolean
  /** `true` mientras se restaura la sesión de Supabase al abrir la app. */
  loading: boolean
  login: (userId: string, password: string) => Promise<LoginResult>
  logout: () => Promise<void>
  /** Vuelve a leer perfiles y progreso después de una mutación. */
  refreshProgress: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function emailFor(slug: string): string {
  return AUTH_EMAIL_OVERRIDES[slug] || `${slug}@${AUTH_EMAIL_DOMAIN}`
}

function buildUser(row: ProgressRow): User {
  const fallback = getUser(row.slug)
  const base: User =
    fallback ??
    ({
      id: row.slug,
      profileId: row.user_id,
      name: row.name || row.slug,
      role: row.role,
      level: 1,
      levelName: 'Mono',
      points: 0,
      xp: 0,
      totalXp: 0,
      xpToNext: 300,
      achievements: 0,
      accent: 'from-[#3f4a2c] to-[#172016]',
    } satisfies User)

  return withUserProgress(
    {
      ...base,
      id: row.slug,
      profileId: row.user_id,
      name: row.name || base.name,
      role: row.role === 'admin' ? 'admin' : 'member',
      avatarUrl: row.avatar_url || base.avatarUrl,
      accent: row.accent || base.accent,
    },
    {
      points: Number(row.points) || 0,
      xpTotal: Number(row.xp_total) || 0,
    },
  )
}

async function fetchRoster(): Promise<User[]> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const { data, error } = await supabase
    .from('user_progress')
    .select(
      'user_id, slug, name, role, avatar_url, accent, points, xp_total',
    )
    .order('points', { ascending: false })
    .order('xp_total', { ascending: false })

  if (error) throw new Error(error.message)

  return ((data ?? []) as ProgressRow[]).map(buildUser)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [roster, setRoster] = useState<User[]>([])
  const [sessionSlug, setSessionSlug] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const requestId = useRef(0)

  const applySession = useCallback(async (session: Session | null) => {
    const currentRequest = ++requestId.current

    if (!session?.user) {
      setSessionSlug(null)
      setLoading(false)
      return
    }

    try {
      const nextRoster = await fetchRoster()
      if (currentRequest !== requestId.current) return

      setRoster(nextRoster)
      const profile = nextRoster.find(
        (member) => member.profileId === session.user.id,
      )
      setSessionSlug(profile?.id ?? null)
    } catch {
      if (currentRequest === requestId.current) setSessionSlug(null)
    } finally {
      if (currentRequest === requestId.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let mounted = true

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) void applySession(data.session)
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) void applySession(session)
      },
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [applySession])

  const refreshProgress = useCallback(async () => {
    if (!sessionSlug || !supabase) return

    try {
      setRoster(await fetchRoster())
    } catch {
      // Mantenemos el último progreso conocido si la red falla.
    }
  }, [sessionSlug])

  useEffect(() => {
    if (!supabase || !sessionSlug) return

    const client = supabase
    const channel = client
      .channel('verano-progress')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => void refreshProgress(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'missions' },
        () => void refreshProgress(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mission_states' },
        () => void refreshProgress(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievements' },
        () => void refreshProgress(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievement_awards' },
        () => void refreshProgress(),
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [sessionSlug, refreshProgress])

  const users = roster.length > 0 ? roster : USERS

  const user = useMemo(
    () =>
      sessionSlug
        ? users.find((member) => member.id === sessionSlug) ?? null
        : null,
    [sessionSlug, users],
  )

  const login = useCallback(
    async (userId: string, password: string): Promise<LoginResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            'Supabase no está configurado. Completá .env.local y reiniciá el servidor.',
        }
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailFor(userId),
        password: password.trim(),
      })

      if (error) {
        const message = error.message.toLowerCase()
        return {
          ok: false,
          error: message.includes('invalid login credentials')
            ? 'Contraseña incorrecta o usuario inexistente en Supabase.'
            : message.includes('email not confirmed')
              ? 'El usuario todavía no está confirmado en Supabase.'
              : error.message,
        }
      }

      if (!data.user) {
        return { ok: false, error: 'Supabase no devolvió el usuario de la sesión.' }
      }

      try {
        const nextRoster = await fetchRoster()
        const profile = nextRoster.find(
          (member) => member.profileId === data.user.id,
        )

        if (!profile) {
          return {
            ok: false,
            error:
              'La sesión existe, pero falta el perfil en public.profiles. Revisá la metadata del usuario.',
          }
        }

        setRoster(nextRoster)
        setSessionSlug(profile.id)
        setLoading(false)
        return { ok: true }
      } catch (loadError) {
        return {
          ok: false,
          error: supabaseErrorMessage(
            loadError,
            'Entraste, pero no pudimos leer tu progreso desde Supabase.',
          ),
        }
      }
    },
    [],
  )

  const logout = useCallback(async () => {
    requestId.current += 1
    setSessionSlug(null)
    setLoading(false)

    if (!supabase) return
    try {
      await supabase.auth.signOut()
    } catch {
      // La sesión local ya quedó cerrada.
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      users,
      isAdmin: user?.role === 'admin',
      loading,
      login,
      logout,
      refreshProgress,
    }),
    [user, users, loading, login, logout, refreshProgress],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de <AuthProvider>.')
  return context
}
