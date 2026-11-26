import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { getNavItem } from '../../config/navigation'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const nav = getNavItem(location.pathname)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.title = `${nav.label} · verano.`
  }, [nav.label])

  return (
    <div className="app-shell min-h-screen bg-ink">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="lg:pl-[252px]">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1500px] px-5 pb-12 pt-2 sm:px-7 sm:pt-7 xl:px-9">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
