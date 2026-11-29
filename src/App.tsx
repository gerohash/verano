import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { NAV_ITEMS } from './config/navigation'
import { AchievementsProvider } from './context/AchievementsContext'
import { ArchiveProvider } from './context/ArchiveContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { MissionProposalsProvider } from './context/MissionProposalsContext'
import { MissionsProvider } from './context/MissionsContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import AchievementsPage from './pages/AchievementsPage'
import ArchivePage from './pages/ArchivePage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import MissionsPage from './pages/MissionsPage'
import PlaceholderPage from './pages/PlaceholderPage'
import ProfilePage from './pages/ProfilePage'
import RankingsPage from './pages/RankingsPage'

const IMPLEMENTED_PATHS = [
  '/mapa',
  '/misiones',
  '/rankings',
  '/logros',
  '/perfil',
  '/archivo',
]

function AppLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink text-[12px] text-muted">
      Cargando el verano…
    </div>
  )
}

function LoginRoute() {
  const { user, loading } = useAuth()
  if (loading) return <AppLoading />
  return user ? <Navigate to="/" replace /> : <LoginPage />
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MissionsProvider>
            <MissionProposalsProvider>
              <AchievementsProvider>
                <ArchiveProvider>
                  <BrowserRouter>
                  <Routes>
                    <Route path="/login" element={<LoginRoute />} />

                    <Route element={<ProtectedRoute />}>
                      <Route element={<AppLayout />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="mapa" element={<MapPage />} />
                        <Route path="misiones" element={<MissionsPage />} />
                        <Route path="rankings" element={<RankingsPage />} />
                        <Route path="logros" element={<AchievementsPage />} />
                        <Route path="perfil" element={<ProfilePage />} />
                        <Route path="archivo" element={<ArchivePage />} />
                        {NAV_ITEMS.filter(
                          (item) =>
                            !item.end && !IMPLEMENTED_PATHS.includes(item.path),
                        ).map((item) => (
                          <Route
                            key={item.path}
                            path={item.path.replace(/^\//, '')}
                            element={<PlaceholderPage />}
                          />
                        ))}
                      </Route>
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                  </BrowserRouter>
                </ArchiveProvider>
              </AchievementsProvider>
            </MissionProposalsProvider>
          </MissionsProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
