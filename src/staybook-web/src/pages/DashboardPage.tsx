import { useQuery } from '@tanstack/react-query'
import { BedDouble, CalendarCheck, Euro, MessageSquareText, Users } from 'lucide-react'
import { Navigate } from 'react-router'
import { api } from '../api/client'
import { StatCard } from '../components/StatCard'
import { useAuth } from '../hooks/useAuth'
import { currency, date, statusLabel } from '../lib/format'

export function DashboardPage() {
  const { user, token } = useAuth()
  const dashboard = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.adminDashboard(token!),
    enabled: user?.role === 'Admin',
  })
  const guestReservations = useQuery({
    queryKey: ['guest-reservations', 'dashboard'],
    queryFn: () => api.guestReservations(token!),
    enabled: user?.role === 'Guest',
  })
  const hostProperties = useQuery({
    queryKey: ['host-properties', 'dashboard'],
    queryFn: () => api.hostAccommodations(token!),
    enabled: user?.role === 'Host',
  })

  if (!user) return <Navigate to="/login" replace />

  if (user.role === 'Admin') {
    const data = dashboard.data
    return (
      <section className="page-stack">
        <div className="page-heading">
          <span className="eyebrow">Admin command center</span>
          <h1>Operational pulse</h1>
          <p>Monitor demand, pending moderation and booking revenue from one dashboard.</p>
        </div>
        <div className="stats-grid">
          <StatCard label="Users" value={String(data?.users ?? '-')} icon={Users} detail="Guests and hosts" />
          <StatCard label="Properties" value={String(data?.accommodations ?? '-')} icon={BedDouble} detail="Active inventory" />
          <StatCard label="Reservations" value={String(data?.reservations ?? '-')} icon={CalendarCheck} detail="All lifecycle states" />
          <StatCard label="Revenue" value={data ? currency.format(data.revenue) : '-'} icon={Euro} detail="Approved + finished" />
        </div>
        <div className="split-grid">
          <div className="panel">
            <h2>Top cities</h2>
            {data?.topCities.map((city) => (
              <div className="metric-row" key={city.city}>
                <span>{city.city}</span>
                <strong>{city.properties} stays</strong>
                <small>{currency.format(city.averagePrice)} avg</small>
              </div>
            ))}
          </div>
          <div className="panel">
            <h2>Recent reservations</h2>
            {data?.recentReservations.map((item) => (
              <div className="timeline-row" key={item.id}>
                <span className={`badge ${item.status.toLowerCase()}`}>{statusLabel(item.status)}</span>
                <strong>{item.accommodationName}</strong>
                <small>{date(item.checkIn)} - {date(item.checkOut)}</small>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (user.role === 'Host') {
    return (
      <section className="page-stack">
        <div className="page-heading">
          <span className="eyebrow">Host studio</span>
          <h1>Welcome back, {user.firstName}</h1>
          <p>Your portfolio currently has {hostProperties.data?.length ?? 0} curated stays.</p>
        </div>
        <div className="property-grid compact">
          {hostProperties.data?.map((item) => (
            <div className="host-mini-card" key={item.id}>
              <img src={item.imageUrl} alt={item.name} />
              <div><strong>{item.name}</strong><span>{currency.format(item.pricePerNight)} / night</span></div>
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <section className="page-stack">
      <div className="page-heading">
        <span className="eyebrow">Guest workspace</span>
        <h1>Your upcoming travel board</h1>
        <p>Track reservation states and turn finished stays into reviews.</p>
      </div>
      <div className="stats-grid">
        <StatCard label="Reservations" value={String(guestReservations.data?.length ?? '-')} icon={CalendarCheck} detail="Across all states" />
        <StatCard label="Pending" value={String(guestReservations.data?.filter((item) => item.status === 'Created').length ?? '-')} icon={MessageSquareText} detail="Waiting for admin" />
      </div>
      <div className="panel">
        <h2>Latest reservations</h2>
        {guestReservations.data?.slice(0, 5).map((item) => (
          <div className="timeline-row" key={item.id}>
            <span className={`badge ${item.status.toLowerCase()}`}>{statusLabel(item.status)}</span>
            <strong>{item.accommodationName}</strong>
            <small>{date(item.checkIn)} - {date(item.checkOut)}</small>
          </div>
        ))}
      </div>
    </section>
  )
}
