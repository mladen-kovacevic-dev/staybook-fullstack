import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { useAuth } from '../hooks/useAuth'

export function AuthPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (auth.user) return <Navigate to="/dashboard" replace />

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)

    try {
      if (mode === 'login') {
        await auth.login({
          username: String(form.get('username')),
          password: String(form.get('password')),
        })
      } else {
        await auth.register({
          username: String(form.get('username')),
          password: String(form.get('password')),
          firstName: String(form.get('firstName')),
          lastName: String(form.get('lastName')),
          email: String(form.get('email')),
          birthDate: String(form.get('birthDate')),
          gender: String(form.get('gender')),
        })
      }
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-art">
        <div className="glass-panel">
          <span className="eyebrow">Premium travel ops</span>
          <h1>One product for guests, hosts and admins.</h1>
          <p>JWT auth, typed API, live dashboards, role based workflows and a booking interface built like a real product.</p>
        </div>
      </div>

      <form className="auth-form" onSubmit={onSubmit}>
        <div className="segmented">
          <button className={mode === 'login' ? 'active' : ''} type="button" onClick={() => setMode('login')}>Sign in</button>
          <button className={mode === 'register' ? 'active' : ''} type="button" onClick={() => setMode('register')}>Register</button>
        </div>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create guest account'}</h2>
        {error && <div className="form-error">{error}</div>}
        {mode === 'register' && (
          <div className="two-col">
            <label>First name<input name="firstName" required defaultValue="Luka" /></label>
            <label>Last name<input name="lastName" required defaultValue="Petrovic" /></label>
            <label>Email<input name="email" type="email" required defaultValue="luka@demo.local" /></label>
            <label>Birth date<input name="birthDate" type="date" required defaultValue="2000-01-01" /></label>
            <label>Gender<input name="gender" required defaultValue="Male" /></label>
          </div>
        )}
        <label>Username<input name="username" required defaultValue={mode === 'login' ? 'admin' : 'luka'} /></label>
        <label>Password<input name="password" type="password" required defaultValue={mode === 'login' ? 'admin123' : 'gost123'} /></label>
        <button className="primary-action tall" disabled={busy} type="submit">{busy ? 'Working...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <div className="demo-grid">
          <button type="button" onClick={() => quickLogin('admin', 'admin123', auth.login, navigate, setError)}>Admin</button>
          <button type="button" onClick={() => quickLogin('gost', 'gost123', auth.login, navigate, setError)}>Guest</button>
          <button type="button" onClick={() => quickLogin('domacin', 'domacin123', auth.login, navigate, setError)}>Host</button>
        </div>
      </form>
    </section>
  )
}

async function quickLogin(
  username: string,
  password: string,
  login: (payload: { username: string; password: string }) => Promise<void>,
  navigate: ReturnType<typeof useNavigate>,
  setError: (value: string) => void,
) {
  try {
    await login({ username, password })
    navigate('/dashboard')
  } catch {
    setError('Demo login failed. Start the API first.')
  }
}
