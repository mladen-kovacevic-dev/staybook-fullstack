import { createContext, useContext, useMemo, useState } from 'react'
import { api } from '../api/client'
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '../api/types'

type AuthState = {
  token: string | null
  user: User | null
}

type AuthContextValue = AuthState & {
  login: (payload: LoginRequest) => Promise<void>
  register: (payload: RegisterRequest) => Promise<void>
  setSession: (payload: AuthResponse) => void
  logout: () => void
}

const storageKey = 'staybook.session'
const AuthContext = createContext<AuthContextValue | null>(null)

function loadSession(): AuthState {
  const raw = localStorage.getItem(storageKey)
  if (!raw) return { token: null, user: null }
  try {
    return JSON.parse(raw) as AuthState
  } catch {
    localStorage.removeItem(storageKey)
    return { token: null, user: null }
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSessionState] = useState<AuthState>(() => loadSession())

  const setSession = (payload: AuthResponse) => {
    const next = { token: payload.token, user: payload.user }
    setSessionState(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      ...session,
      setSession,
      login: async (payload) => setSession(await api.login(payload)),
      register: async (payload) => setSession(await api.register(payload)),
      logout: () => {
        setSessionState({ token: null, user: null })
        localStorage.removeItem(storageKey)
      },
    }),
    [session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
