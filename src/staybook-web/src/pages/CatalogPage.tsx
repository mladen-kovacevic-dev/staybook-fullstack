import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SlidersHorizontal, Sparkles, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import type { Accommodation, AccommodationType } from '../api/types'
import { PropertyCard } from '../components/PropertyCard'
import { useAuth } from '../hooks/useAuth'
import { currency, nights } from '../lib/format'

const today = new Date()
const week = new Date(today)
week.setDate(today.getDate() + 7)
const tenDays = new Date(today)
tenDays.setDate(today.getDate() + 10)

function iso(value: Date) {
  return value.toISOString().slice(0, 10)
}

export function CatalogPage() {
  const { user, token } = useAuth()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState({ search: '', city: '', type: '' as AccommodationType | '', minPrice: '', maxPrice: '', sort: 'ratingDesc' })
  const [selected, setSelected] = useState<Accommodation | null>(null)
  const [booking, setBooking] = useState({ checkIn: iso(week), checkOut: iso(tenDays), guestCount: 2 })

  const accommodations = useQuery({
    queryKey: ['accommodations', filters],
    queryFn: () => api.accommodations(filters),
  })

  const details = useQuery({
    queryKey: ['accommodation', selected?.id],
    queryFn: () => api.accommodationDetails(selected!.id),
    enabled: Boolean(selected),
  })

  const reserve = useMutation({
    mutationFn: () =>
      api.createReservation(token!, {
        accommodationId: selected!.id,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guestCount: booking.guestCount,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['guest-reservations'] })
      setSelected(null)
    },
  })

  return (
    <div className="catalog-page">
      <section className="catalog-hero">
        <div>
          <span className="eyebrow"><Sparkles size={16} /> Curated stays, real workflows</span>
          <h1>Premium stays. Real booking workflows.</h1>
          <p>Search, reserve, review and manage properties through a modern React + .NET 10 stack.</p>
          <div className="hero-actions">
            <Link className="primary-action" to={user ? '/dashboard' : '/login'}>{user ? 'Open workspace' : 'Try demo login'}</Link>
            <span className="hero-proof"><Star size={16} /> Live data from the API</span>
          </div>
        </div>
        <div className="hero-preview">
          <img src="/assets/properties/pinecrest-villa.jpg" alt="Premium mountain villa" />
          <div className="preview-card">
            <strong>Pinecrest Villa</strong>
            <span>{currency.format(184)} / night</span>
          </div>
        </div>
      </section>

      <section className="filter-bar">
        <div className="filter-title"><SlidersHorizontal size={18} /> Find a stay</div>
        <input placeholder="Search by name or vibe" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <input placeholder="City" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} />
        <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value as AccommodationType | '' })}>
          <option value="">Any type</option>
          <option value="Hotel">Hotel</option>
          <option value="Apartment">Apartment</option>
          <option value="Hostel">Hostel</option>
          <option value="Villa">Villa</option>
          <option value="Cabin">Cabin</option>
        </select>
        <input placeholder="Min EUR" type="number" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
        <input placeholder="Max EUR" type="number" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
        <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
          <option value="ratingDesc">Top rated</option>
          <option value="priceAsc">Price low</option>
          <option value="priceDesc">Price high</option>
          <option value="dateDesc">Newest</option>
          <option value="">Name</option>
        </select>
      </section>

      <section className="property-grid">
        {accommodations.data?.map((item) => (
          <PropertyCard key={item.id} item={item} onSelect={setSelected} cta={user?.role === 'Guest' ? 'Book stay' : 'Inspect'} />
        ))}
      </section>

      {selected && (
        <div className="drawer-backdrop" onClick={() => setSelected(null)}>
          <aside className="property-drawer" onClick={(event) => event.stopPropagation()}>
            <img src={selected.imageUrl} alt={selected.name} />
            <div className="drawer-content">
              <button className="ghost-button close" type="button" onClick={() => setSelected(null)}>Close</button>
              <span className="eyebrow">{selected.type} in {selected.city}</span>
              <h2>{selected.name}</h2>
              <p>{selected.description}</p>
              <div className="drawer-stats">
                <span>{currency.format(selected.pricePerNight)} / night</span>
                <span>{selected.maxGuests} guests</span>
                <span>{selected.averageRating || 'New'} rating</span>
              </div>

              {user?.role === 'Guest' ? (
                <form className="booking-panel" onSubmit={(event) => { event.preventDefault(); reserve.mutate() }}>
                  <label>Check in<input type="date" value={booking.checkIn} onChange={(e) => setBooking({ ...booking, checkIn: e.target.value })} /></label>
                  <label>Check out<input type="date" value={booking.checkOut} onChange={(e) => setBooking({ ...booking, checkOut: e.target.value })} /></label>
                  <label>Guests<input type="number" min={1} max={selected.maxGuests} value={booking.guestCount} onChange={(e) => setBooking({ ...booking, guestCount: Number(e.target.value) })} /></label>
                  <div className="price-summary">
                    <span>{nights(booking.checkIn, booking.checkOut)} nights</span>
                    <strong>{currency.format(nights(booking.checkIn, booking.checkOut) * selected.pricePerNight)}</strong>
                  </div>
                  {reserve.error && <div className="form-error">{reserve.error.message}</div>}
                  <button className="primary-action tall" disabled={reserve.isPending} type="submit">Request reservation</button>
                </form>
              ) : (
                <Link className="primary-action tall" to="/login">Sign in as guest to reserve</Link>
              )}

              <div className="review-stack">
                <h3>Guest signal</h3>
                {details.data?.reviews.length ? details.data.reviews.map((review) => (
                  <article key={review.id} className="mini-review">
                    <strong>{review.title}</strong>
                    <span>{review.rating}/5 by {review.reviewerName}</span>
                    <p>{review.content}</p>
                  </article>
                )) : <p className="muted">No approved reviews yet.</p>}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
