import { CalendarDays, MapPin, Star, Users } from 'lucide-react'
import type { Accommodation } from '../api/types'
import { currency, date } from '../lib/format'

type Props = {
  item: Accommodation
  onSelect: (item: Accommodation) => void
  cta?: string
}

export function PropertyCard({ item, onSelect, cta = 'Inspect' }: Props) {
  return (
    <article className="property-card">
      <button className="property-image-button" type="button" onClick={() => onSelect(item)}>
        <img src={item.imageUrl} alt={item.name} />
        <span className="floating-pill">{item.type}</span>
      </button>
      <div className="property-body">
        <div className="property-title">
          <div>
            <h3>{item.name}</h3>
            <p><MapPin size={15} /> {item.city}, {item.address}</p>
          </div>
          <div className="price">
            <strong>{currency.format(item.pricePerNight)}</strong>
            <span>/ night</span>
          </div>
        </div>
        <p className="description">{item.description}</p>
        <div className="property-meta">
          <span><Star size={15} /> {item.averageRating || 'New'} {item.reviewCount > 0 && `(${item.reviewCount})`}</span>
          <span><Users size={15} /> {item.maxGuests} guests</span>
          <span><CalendarDays size={15} /> {date(item.datePosted)}</span>
        </div>
        <button className="primary-action" type="button" onClick={() => onSelect(item)}>
          {cta}
        </button>
      </div>
    </article>
  )
}
