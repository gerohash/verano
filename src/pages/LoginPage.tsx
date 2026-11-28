import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import { Brand } from '../components/Brand'
import { IntroVideoOverlay } from '../components/IntroVideoOverlay'
import { SunMark } from '../components/SunMark'
import { Avatar } from '../components/ui/Avatar'
import { useAuth } from '../context/AuthContext'
import { USERS } from '../data/users'
import { getSeasonInfo, SEASON } from '../lib/season'
import { isSupabaseConfigured } from '../lib/supabase'
import { cn } from '../lib/cn'

/** Solo rutas internas conocidas: evita redirecciones abiertas. */
const SAFE_REDIRECTS = new Set([
  '/',
  '/misiones',
  '/rankings',
  '/logros',
  '/perfil',
  '/archivo',
])

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const stateFrom = (location.state as { from?: string } | null)?.from
  const redirectTo = stateFrom && SAFE_REDIRECTS.has(stateFrom) ? stateFrom : '/'
  const season = getSeasonInfo()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedUser = USERS.find((user) => user.id === selectedId)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedId) {
      setError('Elegí tu perfil para entrar.')
      return
    }
    if (!password.trim()) {
      setError('Escribí tu contraseña de Supabase.')
      return
    }
    if (!isSupabaseConfigured) {
      setError(
        'Falta configurar .env.local con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. Reiniciá el servidor después de guardarlo.',
      )
      return
    }

    setError(null)
    setLoading(true)

    const result = await login(selectedId, password)
    if (!result.ok) {
      setError(result.error ?? 'No pudimos iniciar sesión. Probá de nuevo.')
      setLoading(false)
      return
    }

    navigate(redirectTo, { replace: true })
  }

  return (
    <div className="login-shell grain relative min-h-screen overflow-hidden bg-ink">
      <img
        src="/banner-mono.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[32%_38%] opacity-[0.26] grayscale"
      />
      <div
        className="login-glow pointer-events-none absolute inset-0 bg-[radial-gradient(75%_55%_at_12%_18%,rgba(61,53,32,0.55),transparent_62%)]"
        aria-hidden="true"
      />
      <div
        className="login-fade pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(11,15,25,0.58)_0%,rgba(11,15,25,0.8)_46%,#0b0f19_80%)]"
        aria-hidden="true"
      />

      <main className="relative z-10 mx-auto grid min-h-screen w-full max-w-[1340px] items-center gap-14 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_432px] lg:px-12 xl:gap-24 xl:px-16">
        <section className="hidden max-w-[560px] flex-col justify-between self-stretch py-2 lg:flex">
          <Brand />

          <div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
              <p className="eyebrow text-fog/80">
                {SEASON.project} · {season.daysLeft} días
              </p>
            </div>

            <h1 className="theme-title mt-6 font-display text-[52px] leading-[1.02] tracking-[-0.01em] text-white xl:text-[58px]">
              Un verano,
              <br />
              <span className="italic text-gold-soft">mil historias.</span>
            </h1>

            <p className="mt-6 max-w-md text-[13px] leading-relaxed text-muted">
              Del {SEASON.startLabel} al {SEASON.endLabel}. Cuatro amigos, una temporada y todo
              por vivir.
            </p>
          </div>

          <div>
            <div className="flex -space-x-2">
              {USERS.map((user) => (
                <span key={user.id} className="rounded-full ring-2 ring-ink">
                  <Avatar user={user} size="sm" />
                </span>
              ))}
            </div>
            <p className="mt-4 text-[11.5px] text-muted">Gero · Tomi · Nico · Mateo</p>

            <p className="mt-7 max-w-md font-display text-[19px] italic leading-snug text-white/65">
              “Prefiero morir de pie que vivir de rodillas.”
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[432px]">
          <div className="mb-8 flex justify-center lg:hidden">
            <Brand />
          </div>

          <div className="login-card w-full rounded-2xl border border-line bg-[#0e1420]/90 p-6 shadow-[0_40px_120px_-50px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Acceso privado</p>
              <span className="rounded-full border border-line bg-white/[0.02] px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] text-muted">
                4 perfiles
              </span>
            </div>

            <h2 className="mt-3.5 font-display text-[29px] italic leading-tight text-white">
              ¿Quién entra al verano?
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Elegí tu perfil y entrá con tu contraseña de Supabase.
            </p>

            <form className="mt-6" onSubmit={handleSubmit} noValidate>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Elegir perfil">
                {USERS.map((user) => {
                  const isSelected = user.id === selectedId
                  return (
                    <button
                      key={user.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedId(user.id)
                        setPassword('')
                        setShowPassword(false)
                        setError(null)
                      }}
                      className={cn(
                        'flex flex-col items-center gap-2 rounded-xl border px-1 py-3 transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50',
                        isSelected
                          ? 'border-warmLine bg-warm shadow-[0_0_0_1px_rgba(229,193,88,0.18)]'
                          : 'border-transparent bg-white/[0.02] hover:border-line hover:bg-white/[0.04]',
                      )}
                    >
                      <span
                        className={cn(
                          'rounded-full ring-1 transition',
                          isSelected ? 'ring-gold/70' : 'ring-transparent',
                        )}
                      >
                        <Avatar user={user} size="md" />
                      </span>
                      <span
                        className={cn(
                          'text-[11.5px] font-medium',
                          isSelected ? 'text-white' : 'text-muted',
                        )}
                      >
                        {user.name}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-6">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="password" className="eyebrow">
                    Contraseña
                  </label>
                  {selectedUser && (
                    <span className="text-[10.5px] text-muted/80">Entrando como {selectedUser.name}</span>
                  )}
                </div>

                <div className="relative mt-2">
                  <Lock
                    size={15}
                    strokeWidth={1.7}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError(null)
                    }}
                    autoComplete="current-password"
                    placeholder="Tu contraseña de Supabase"
                    className="h-11 w-full rounded-lg border border-line bg-[#0a0f19] pl-10 pr-11 text-[13px] text-white placeholder:text-muted/60 transition focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-3 text-[11.5px] text-[#e2a297]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-gold mt-5 h-11 w-full text-[12.5px]"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Entrando…
                  </>
                ) : (
                  <>
                    Entrar al verano
                    <ArrowRight size={15} strokeWidth={2} />
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-[10px] text-muted/70">
                Usá la contraseña creada para tu usuario en Supabase.
              </p>
            </form>

            <div className="mt-6 flex items-center gap-2.5 border-t border-line/70 pt-5">
              <SunMark size={15} className="text-gold" />
              <p className="text-[9px] font-medium uppercase tracking-[0.22em] text-muted">
                Hecho para recordar
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-[10.5px] text-muted/60">
            Un proyecto privado de cuatro amigos.
          </p>
        </section>
      </main>

      <IntroVideoOverlay />
    </div>
  )
}
