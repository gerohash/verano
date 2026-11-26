import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  LogOut,
  Menu,
  Palette,
  ShieldCheck,
  Star,
  UserRound,
  Zap,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { getNavItem } from '../../config/navigation'
import { getSeasonInfo } from '../../lib/season'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { LevelBadge } from '../ui/LevelBadge'

function ThemeToggle() {
  const { theme, setTheme, toggleTheme } = useTheme()

  return (
    <>
      <div
        className="hidden items-center gap-0.5 rounded-full border border-line bg-white/[0.02] p-0.5 sm:flex"
        role="group"
        aria-label="Tema visual"
      >
        <button
          type="button"
          onClick={() => setTheme('classic')}
          aria-pressed={theme === 'classic'}
          className={cn(
            'h-7 rounded-full px-2.5 text-[9.5px] font-medium transition duration-200',
            theme === 'classic'
              ? 'bg-warm text-gold'
              : 'text-muted hover:text-white',
          )}
        >
          Clásico
        </button>
        <button
          type="button"
          onClick={() => setTheme('gta6')}
          aria-pressed={theme === 'gta6'}
          className={cn(
            'h-7 rounded-full px-2.5 text-[9.5px] font-medium transition duration-200',
            theme === 'gta6'
              ? 'bg-gradient-to-r from-[#ff2a85] via-[#9d4edd] to-[#fbbf24] text-white shadow-[0_0_16px_-6px_rgba(255,42,133,0.8)]'
              : 'text-muted hover:text-white',
          )}
        >
          GTA 6
        </button>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className="icon-btn relative sm:hidden"
        aria-label={
          theme === 'gta6' ? 'Cambiar al tema clásico' : 'Activar el tema GTA 6'
        }
        title="Cambiar tema visual"
      >
        <Palette size={16} strokeWidth={1.8} />
        <span
          className={cn(
            'absolute right-2 top-2 h-1 w-1 rounded-full',
            theme === 'gta6'
              ? 'bg-[#ff2a85] shadow-[0_0_6px_rgba(255,42,133,0.9)]'
              : 'bg-gold',
          )}
          aria-hidden="true"
        />
      </button>
    </>
  )
}

function UserMenu() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  if (!user) return null

  return (
    <div ref={ref} className="relative ml-1 flex items-center gap-1.5">
      <LevelBadge
        level={user.level}
        levelName={user.levelName}
        size="sm"
        tooltipAlign="end"
      />
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Abrir menú de usuario"
        aria-expanded={open}
        className="rounded-full transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
      >
        <Avatar user={user} size="sm" className="h-[34px] w-[34px]" />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-60 animate-soft-in overflow-hidden rounded-xl border border-line bg-[#0e1420] p-1.5 shadow-2xl">
          <div className="px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
              <LevelBadge
                level={user.level}
                levelName={user.levelName}
                size="sm"
                showLabel
                showTooltip={false}
              />
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[10.5px] text-muted">
              {isAdmin ? (
                <>
                  <ShieldCheck size={12} className="text-gold" />
                  Administrador
                </>
              ) : (
                'Miembro del verano'
              )}
            </p>
          </div>

          <div className="my-1 h-px bg-line/70" />

          <button
            type="button"
            onClick={() => {
              setOpen(false)
              navigate('/perfil')
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] text-fog transition hover:bg-white/[0.04] hover:text-white"
          >
            <UserRound size={15} strokeWidth={1.7} />
            Ver mi perfil
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false)
              void logout()
              navigate('/login', { replace: true })
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] text-[#e2a297] transition hover:bg-[#2a1a17] hover:text-[#f0b8ad]"
          >
            <LogOut size={15} strokeWidth={1.7} />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}

interface TopbarProps {
  onMenu: () => void
}

export function Topbar({ onMenu }: TopbarProps) {
  const { user } = useAuth()
  const location = useLocation()
  const nav = getNavItem(location.pathname)
  const season = getSeasonInfo()

  const subtitle =
    location.pathname === '/' && user ? `Qué bueno verte, ${user.name}.` : nav.subtitle

  const statusDot =
    season.status === 'active'
      ? 'bg-mint shadow-[0_0_8px_rgba(132,215,182,0.7)]'
      : season.status === 'upcoming'
        ? 'bg-gold shadow-[0_0_8px_rgba(229,193,88,0.55)]'
        : 'bg-muted'

  return (
    <header className="app-topbar sticky top-0 z-30 bg-ink/95 backdrop-blur">
      <div className="mx-auto flex h-[76px] w-full max-w-[1500px] items-center gap-3 px-5 sm:px-7 xl:px-9">
        <button
          type="button"
          onClick={onMenu}
          className="icon-btn -ml-1 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu size={19} />
        </button>

        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <h1 className="truncate text-[18px] font-semibold tracking-[-0.01em] text-white">
            {nav.label}
          </h1>
          <span className="hidden h-4 w-px bg-line sm:block" aria-hidden="true" />
          <p className="hidden truncate text-[12.5px] text-muted sm:block">{subtitle}</p>
        </div>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
          <span className="mr-2 hidden items-center gap-2 text-[11.5px] text-fog md:flex">
            <span className={cn('h-1.5 w-1.5 rounded-full', statusDot)} />
            {season.statusLabel}
          </span>

          {user && (
            <div
              className="mr-0.5 flex items-center gap-1 sm:mr-1 sm:gap-1.5"
              aria-label="Tu progreso"
            >
              <span
                className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-white/[0.02] px-2 text-[10.5px] font-medium text-fog sm:gap-1.5 sm:px-2.5"
                title="Puntos de la temporada"
              >
                <Star size={11} strokeWidth={1.9} className="text-gold" />
                <span className="tabular-nums text-white/90">{user.points}</span>
                <span className="hidden text-muted sm:inline">pts</span>
              </span>
              <span
                className="hidden h-8 items-center gap-1 rounded-full border border-line bg-white/[0.02] px-2 text-[10.5px] font-medium text-fog min-[360px]:inline-flex sm:gap-1.5 sm:px-2.5"
                title={
                  user.xpToNext > 0
                    ? `Nivel ${user.level} · ${user.xp}/${user.xpToNext} XP`
                    : `Nivel máximo · ${user.totalXp} XP totales`
                }
              >
                <Zap size={11} strokeWidth={1.9} className="text-gold" />
                <span className="tabular-nums text-white/90">{user.totalXp}</span>
                <span className="hidden text-muted sm:inline">XP</span>
              </span>
            </div>
          )}

          <ThemeToggle />

          <button
            type="button"
            className="icon-btn hidden sm:inline-flex"
            aria-label="Notificaciones"
          >
            <Bell size={17} strokeWidth={1.7} />
          </button>

          <UserMenu />
        </div>
      </div>
    </header>
  )
}
