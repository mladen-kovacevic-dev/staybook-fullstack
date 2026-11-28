import {
  BarChart3,
  BedDouble,
  CalendarCheck,
  Home,
  LogOut,
  MessageSquareText,
  Search,
  Shield,
  UserCircle,
  Users,
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../hooks/useAuth'

const roleTone = {
  Guest: 'Guest workspace',
  Host: 'Host operations',
  Admin: 'Admin command',
}

export function Shell() {
  const { user, logout } = useAuth()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">SB</div>
          <div>
            <strong>StayBook</strong>
            <span>Modern booking OS</span>
          </div>
        </div>

        <nav className="side-nav">
          <NavLink to="/">
            <Search size={18} /> Explore
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard">
                <BarChart3 size={18} /> Dashboard
              </NavLink>
              <NavLink to="/profile">
                <UserCircle size={18} /> Profile
              </NavLink>
            </>
          )}
          {user?.role === 'Guest' && (
            <>
              <NavLink to="/reservations">
                <CalendarCheck size={18} /> Reservations
              </NavLink>
              <NavLink to="/reviews">
                <MessageSquareText size={18} /> Reviews
              </NavLink>
            </>
          )}
          {user?.role === 'Host' && (
            <NavLink to="/host">
              <Home size={18} /> Host studio
            </NavLink>
          )}
          {user?.role === 'Admin' && (
            <>
              <NavLink to="/admin/users">
                <Users size={18} /> Users
              </NavLink>
              <NavLink to="/admin/operations">
                <Shield size={18} /> Operations
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <>
              <div className="user-chip">
                <div className="avatar">{user.firstName[0]}</div>
                <div>
                  <strong>{user.firstName} {user.lastName}</strong>
                  <span>{roleTone[user.role]}</span>
                </div>
              </div>
              <button className="ghost-button" type="button" onClick={logout}>
                <LogOut size={17} /> Sign out
              </button>
            </>
          ) : (
            <NavLink className="login-card" to="/login">
              <BedDouble size={20} />
              <span>Sign in to book, host or manage.</span>
            </NavLink>
          )}
        </div>
      </aside>

      <main className="main-surface">
        <Outlet />
      </main>
    </div>
  )
}
