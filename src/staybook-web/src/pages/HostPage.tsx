import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { api } from '../api/client'
import type { Accommodation, AccommodationRequest, AccommodationType } from '../api/types'
import { PropertyCard } from '../components/PropertyCard'
import { useAuth } from '../hooks/useAuth'

const blank: AccommodationRequest = {
  name: '',
  type: 'Apartment',
  description: '',
  address: '',
  city: '',
  pricePerNight: 120,
  maxGuests: 2,
  imageUrl: '/assets/properties/panorama-loft.jpg',
  isAvailable: true,
}

export function HostPage() {
  const { user, token } = useAuth()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<Accommodation | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const properties = useQuery({
    queryKey: ['host-properties'],
    queryFn: () => api.hostAccommodations(token!),
    enabled: user?.role === 'Host',
  })
  const save = useMutation({
    mutationFn: (payload: AccommodationRequest) =>
      editing ? api.updateAccommodation(token!, editing.id, payload) : api.createAccommodation(token!, payload),
    onSuccess: async () => {
      setEditing(null)
      setCreateOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['host-properties'] })
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteAccommodation(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['host-properties'] }),
  })

  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'Host') return <Navigate to="/dashboard" replace />

  return (
    <section className="page-stack">
      <div className="page-heading with-action">
        <div>
          <span className="eyebrow">Host studio</span>
          <h1>Inventory that sells the stay</h1>
          <p>Manage property content, availability, prices and capacity with a focused host workspace.</p>
        </div>
        <button className="primary-action" type="button" onClick={() => setCreateOpen(true)}>New property</button>
      </div>
      <div className="property-grid">
        {properties.data?.map((item) => (
          <div key={item.id} className="managed-card">
            <PropertyCard item={item} onSelect={setEditing} cta="Edit" />
            <button className="ghost-button danger" type="button" onClick={() => remove.mutate(item.id)}>Delete</button>
          </div>
        ))}
      </div>
      {(editing || createOpen) && (
        <AccommodationForm
          initial={editing}
          onClose={() => { setEditing(null); setCreateOpen(false) }}
          onSave={(payload) => save.mutate(payload)}
          error={save.error?.message}
        />
      )}
    </section>
  )
}

function AccommodationForm({ initial, onClose, onSave, error }: {
  initial: Accommodation | null
  onClose: () => void
  onSave: (payload: AccommodationRequest) => void
  error?: string
}) {
  const value = initial ?? blank
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <form className="modal-card wide" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        onSave({
          name: String(form.get('name')),
          type: String(form.get('type')) as AccommodationType,
          description: String(form.get('description')),
          address: String(form.get('address')),
          city: String(form.get('city')),
          pricePerNight: Number(form.get('pricePerNight')),
          maxGuests: Number(form.get('maxGuests')),
          imageUrl: String(form.get('imageUrl')),
          isAvailable: form.get('isAvailable') === 'on',
        })
      }} onClick={(event) => event.stopPropagation()}>
        <h2>{initial ? 'Edit property' : 'New property'}</h2>
        <div className="two-col">
          <label>Name<input name="name" required defaultValue={value.name} /></label>
          <label>Type<select name="type" defaultValue={value.type}>
            {['Hotel', 'Apartment', 'Hostel', 'Villa', 'Cabin'].map((type) => <option key={type} value={type}>{type}</option>)}
          </select></label>
          <label>City<input name="city" required defaultValue={value.city} /></label>
          <label>Address<input name="address" required defaultValue={value.address} /></label>
          <label>Price<input name="pricePerNight" type="number" required defaultValue={value.pricePerNight} /></label>
          <label>Max guests<input name="maxGuests" type="number" required defaultValue={value.maxGuests} /></label>
          <label>Image URL<input name="imageUrl" required defaultValue={value.imageUrl} /></label>
          <label className="switch-row"><input name="isAvailable" type="checkbox" defaultChecked={value.isAvailable} /> Available</label>
        </div>
        <label>Description<textarea name="description" rows={5} required defaultValue={value.description} /></label>
        {error && <div className="form-error">{error}</div>}
        <button className="primary-action tall" type="submit">Save property</button>
      </form>
    </div>
  )
}
