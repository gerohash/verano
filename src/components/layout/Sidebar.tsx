import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import { NAV_ITEMS } from '../../config/navigation'
import { getSeasonInfo } from '../../lib/season'
import { cn } from '../../lib/cn'
import { Brand } from '../Brand'
import { InstallAppButton } from '../pwa/InstallAppButton'
import { PushNotificationsButton } from '../pwa/PushNotificationsButton'
import { SunMark } from '../SunMark'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const season = getSeasonInfo()

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <aside
        className={cn(
          'app-sidebar fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-line/70 bg-ink transition-transform duration-300 ease-out lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Barra lateral"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-8 pt-8">
          <div className="flex items-center justify-between px-2">
            <Brand to="/" />
            <button
              type="button"
              onClick={onClose}
              className="icon-btn -mr-2 lg:hidden"
              aria-label="Cerrar menú"
            >
              <X size={17} />
            </button>
          </div>

          <p className="mt-9 px-2 text-[9px] font-medium uppercase tracking-[0.26em] text-muted">
            Temporada 2026
          </p>

          <nav className="mt-4 space-y-1" aria-label="Navegación principal">
            {NAV_ITEMS.map(({ path, label, icon: Icon, end }) => (
              <NavLink
                key={path}
                to={path}
                end={end}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'group flex h-11 items-center gap-3 rounded-[10px] border px-3 text-[14px] font-medium transition duration-200',
                    isActive
                      ? 'border-warmLine bg-warm text-white shadow-[0_1px_0_rgba(229,193,88,0.08)_inset]'
                      : 'border-transparent text-muted hover:bg-white/[0.03] hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={17}
                      strokeWidth={1.65}
                      className={cn(
                        'transition-colors',
                        isActive ? 'text-gold' : 'text-muted group-hover:text-fog',
                      )}
                    />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <InstallAppButton />
          <PushNotificationsButton className="mt-3" />

          <div className="mt-auto pt-10">
            <div className="rounded-xl border border-line bg-[#0d1320] p-4">
              <SunMark size={21} className="text-gold" />
              <p className="mt-2.5 text-[13.5px] font-semibold leading-snug text-white">
                {season.daysLeft} días hasta el cierre
              </p>
              <div className="my-3 h-px bg-line/80" />
              <p className="text-[11.5px] leading-relaxed text-muted">{season.widgetCopy}</p>
            </div>

            <p className="mt-4 px-1 text-[8.5px] font-medium uppercase tracking-[0.24em] text-[#4a5566]">
              Hecho para recordar.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
