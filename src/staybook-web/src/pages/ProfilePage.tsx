import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Navigate } from 'react-router'
import { api } from '../api/client'
import { useAuth } from '../hooks/useAuth'

export function ProfilePage() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const update = useMutation({
    mutationFn: (payload: Record<string, FormDataEntryValue>) =>
      api.updateMe(auth.token!, {
        firstName: String(payload.firstName),
        lastName: String(payload.lastName),
        email: String(payload.email),
        birthDate: String(payload.birthDate),
        gender: String(payload.gender),
        newPassword: String(payload.newPassword || ''),
      }),
    onSuccess: async (user) => {
      if (auth.token) auth.setSession({ token: auth.token, user })
      await queryClient.invalidateQueries()
    },
  })

  if (!auth.user) return <Navigate to="/login" replace />

  return (
    <section className="form-page">
      <div className="page-heading">
        <span className="eyebrow">Account</span>
        <h1>Profile settings</h1>
      </div>
      <form className="surface-form" onSubmit={(event) => {
        event.preventDefault()
        update.mutate(Object.fromEntries(new FormData(event.currentTarget)))
      }}>
        <div className="two-col">
          <label>First name<input name="firstName" defaultValue={auth.user.firstName} /></label>
          <label>Last name<input name="lastName" defaultValue={auth.user.lastName} /></label>
          <label>Email<input name="email" type="email" defaultValue={auth.user.email} /></label>
          <label>Birth date<input name="birthDate" type="date" defaultValue={auth.user.birthDate} /></label>
          <label>Gender<input name="gender" defaultValue={auth.user.gender} /></label>
          <label>New password<input name="newPassword" type="password" placeholder="Leave empty to keep current" /></label>
        </div>
        {update.error && <div className="form-error">{update.error.message}</div>}
        {update.isSuccess && <div className="form-success">Profile saved.</div>}
        <button className="primary-action tall" type="submit">Save profile</button>
      </form>
    </section>
  )
}
