import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { api } from '../api/client'
import type { UserRole } from '../api/types'
import { useAuth } from '../hooks/useAuth'
import { date } from '../lib/format'

export function AdminUsersPage() {
  const { user, token } = useAuth()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState({ search: '', role: '' as UserRole | '' })
  const [createOpen, setCreateOpen] = useState(false)
  const users = useQuery({
    queryKey: ['admin-users', filters],
    queryFn: () => api.adminUsers(token!, filters),
    enabled: user?.role === 'Admin',
  })
  const create = useMutation({
    mutationFn: (payload: Record<string, FormDataEntryValue>) => api.createHost(token!, {
      username: String(payload.username),
      password: String(payload.password),
      firstName: String(payload.firstName),
      lastName: String(payload.lastName),
      email: String(payload.email),
      birthDate: String(payload.birthDate),
      gender: String(payload.gender),
    }),
    onSuccess: async () => {
      setCreateOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteUser(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'Admin') return <Navigate to="/dashboard" replace />

  return (
    <section className="page-stack">
      <div className="page-heading with-action">
        <div>
          <span className="eyebrow">Admin users</span>
          <h1>Guests and hosts</h1>
          <p>Search, segment and manage identities. Deleting a guest cancels active reservations.</p>
        </div>
        <button className="primary-action" type="button" onClick={() => setCreateOpen(true)}>Create host</button>
      </div>
      <div className="filter-bar slim">
        <input placeholder="Search users" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value as UserRole | '' })}>
          <option value="">All roles</option>
          <option value="Guest">Guest</option>
          <option value="Host">Host</option>
        </select>
      </div>
      <div className="data-table">
        {users.data?.map((item) => (
          <div className="user-row" key={item.id}>
            <div className="avatar">{item.firstName[0]}</div>
            <div><strong>{item.firstName} {item.lastName}</strong><span>{item.username} - {item.email}</span></div>
            <span className="badge neutral">{item.role}</span>
            <span>{date(item.birthDate)}</span>
            <button className="ghost-button danger" type="button" onClick={() => remove.mutate(item.id)}>Delete</button>
          </div>
        ))}
      </div>
      {createOpen && (
        <div className="drawer-backdrop" onClick={() => setCreateOpen(false)}>
          <form className="modal-card" onSubmit={(event) => {
            event.preventDefault()
            create.mutate(Object.fromEntries(new FormData(event.currentTarget)))
          }} onClick={(event) => event.stopPropagation()}>
            <h2>Create host</h2>
            <div className="two-col">
              <label>Username<input name="username" required defaultValue="host-new" /></label>
              <label>Password<input name="password" required defaultValue="domacin123" /></label>
              <label>First name<input name="firstName" required defaultValue="Stefan" /></label>
              <label>Last name<input name="lastName" required defaultValue="Host" /></label>
              <label>Email<input name="email" type="email" required defaultValue="stefan@demo.local" /></label>
              <label>Birth date<input name="birthDate" type="date" required defaultValue="1991-03-12" /></label>
              <label>Gender<input name="gender" required defaultValue="Male" /></label>
            </div>
            {create.error && <div className="form-error">{create.error.message}</div>}
            <button className="primary-action tall" type="submit">Create</button>
          </form>
        </div>
      )}
    </section>
  )
}
