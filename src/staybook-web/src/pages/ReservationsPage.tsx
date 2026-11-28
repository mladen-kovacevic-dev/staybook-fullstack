import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate } from 'react-router'
import { api } from '../api/client'
import { useAuth } from '../hooks/useAuth'
import { currency, date, statusLabel } from '../lib/format'

export function ReservationsPage() {
  const { user, token } = useAuth()
  const queryClient = useQueryClient()
  const reservations = useQuery({
    queryKey: ['guest-reservations'],
    queryFn: () => api.guestReservations(token!),
    enabled: user?.role === 'Guest',
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api.cancelReservation(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['guest-reservations'] }),
  })

  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'Guest') return <Navigate to="/dashboard" replace />

  return (
    <section className="page-stack">
      <div className="page-heading">
        <span className="eyebrow">Guest reservations</span>
        <h1>Reservation lifecycle</h1>
        <p>Created requests wait for admin approval; approved stays can be cancelled until 24h before check-in.</p>
      </div>
      <div className="data-table">
        {reservations.data?.map((item) => (
          <div className="reservation-row" key={item.id}>
            <img src={item.accommodationImageUrl} alt={item.accommodationName} />
            <div>
              <strong>{item.accommodationName}</strong>
              <span>{item.accommodationCity}</span>
            </div>
            <div><span>{date(item.checkIn)}</span><small>Check in</small></div>
            <div><span>{date(item.checkOut)}</span><small>Check out</small></div>
            <div><span>{currency.format(item.totalPrice)}</span><small>{item.guestCount} guests</small></div>
            <span className={`badge ${item.status.toLowerCase()}`}>{statusLabel(item.status)}</span>
            {(item.status === 'Created' || item.status === 'Approved') && (
              <button className="ghost-button danger" type="button" onClick={() => cancel.mutate(item.id)}>Cancel</button>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
