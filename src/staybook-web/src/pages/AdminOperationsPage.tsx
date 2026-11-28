import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate } from 'react-router'
import { api } from '../api/client'
import type { ReservationStatus, ReviewStatus } from '../api/types'
import { useAuth } from '../hooks/useAuth'
import { currency, date, statusLabel } from '../lib/format'

export function AdminOperationsPage() {
  const { user, token } = useAuth()
  const queryClient = useQueryClient()
  const reservations = useQuery({
    queryKey: ['admin-reservations'],
    queryFn: () => api.adminReservations(token!),
    enabled: user?.role === 'Admin',
  })
  const reviews = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => api.adminReviews(token!),
    enabled: user?.role === 'Admin',
  })
  const updateReservation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReservationStatus }) => api.updateReservationStatus(token!, id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-reservations'] }),
  })
  const moderate = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReviewStatus }) => api.moderateReview(token!, id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-reviews'] }),
  })

  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'Admin') return <Navigate to="/dashboard" replace />

  return (
    <section className="page-stack">
      <div className="page-heading">
        <span className="eyebrow">Admin operations</span>
        <h1>Reservations and review moderation</h1>
        <p>Approve, cancel or finish reservations, then moderate guest content before it becomes public.</p>
      </div>
      <div className="split-grid wide">
        <div className="panel">
          <h2>Reservations</h2>
          <div className="ops-list">
            {reservations.data?.map((item) => (
              <article className="ops-card" key={item.id}>
                <div>
                  <span className={`badge ${item.status.toLowerCase()}`}>{statusLabel(item.status)}</span>
                  <h3>{item.accommodationName}</h3>
                  <p>{item.guestName} - {date(item.checkIn)} to {date(item.checkOut)} - {currency.format(item.totalPrice)}</p>
                </div>
                <select value={item.status} onChange={(e) => updateReservation.mutate({ id: item.id, status: e.target.value as ReservationStatus })}>
                  {['Created', 'Approved', 'Cancelled', 'Finished'].map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                </select>
              </article>
            ))}
          </div>
        </div>
        <div className="panel">
          <h2>Review queue</h2>
          <div className="ops-list">
            {reviews.data?.map((item) => (
              <article className="ops-card" key={item.id}>
                <div>
                  <span className={`badge ${item.status.toLowerCase()}`}>{statusLabel(item.status)}</span>
                  <h3>{item.title}</h3>
                  <p>{item.content}</p>
                  <small>{item.accommodationName} - {item.rating}/5 by {item.reviewerName}</small>
                </div>
                <div className="row-actions">
                  <button className="ghost-button" type="button" onClick={() => moderate.mutate({ id: item.id, status: 'Approved' })}>Approve</button>
                  <button className="ghost-button danger" type="button" onClick={() => moderate.mutate({ id: item.id, status: 'Rejected' })}>Reject</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
