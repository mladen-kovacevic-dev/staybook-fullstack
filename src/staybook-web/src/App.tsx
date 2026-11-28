import { Navigate, Route, Routes } from 'react-router'
import { Shell } from './components/Shell'
import { useAuth } from './hooks/useAuth'
import { AdminOperationsPage } from './pages/AdminOperationsPage'
import { AdminUsersPage } from './pages/AdminUsersPage'
import { AuthPage } from './pages/AuthPage'
import { CatalogPage } from './pages/CatalogPage'
import { DashboardPage } from './pages/DashboardPage'
import { HostPage } from './pages/HostPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReservationsPage } from './pages/ReservationsPage'
import { ReviewsPage } from './pages/ReviewsPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<CatalogPage />} />
        <Route path="login" element={<AuthPage />} />
        <Route path="dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
        <Route path="reservations" element={<RequireAuth><ReservationsPage /></RequireAuth>} />
        <Route path="reviews" element={<RequireAuth><ReviewsPage /></RequireAuth>} />
        <Route path="host" element={<RequireAuth><HostPage /></RequireAuth>} />
        <Route path="admin/users" element={<RequireAuth><AdminUsersPage /></RequireAuth>} />
        <Route path="admin/operations" element={<RequireAuth><AdminOperationsPage /></RequireAuth>} />
      </Route>
    </Routes>
  )
}
