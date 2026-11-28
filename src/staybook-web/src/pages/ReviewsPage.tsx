import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { api } from '../api/client'
import type { Review } from '../api/types'
import { useAuth } from '../hooks/useAuth'
import { statusLabel } from '../lib/format'

export function ReviewsPage() {
  const { user, token } = useAuth()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<Review | null>(null)
  const reviews = useQuery({
    queryKey: ['guest-reviews'],
    queryFn: () => api.guestReviews(token!),
    enabled: user?.role === 'Guest',
  })
  const save = useMutation({
    mutationFn: (payload: { review: Review; title: string; content: string; rating: number }) =>
      api.updateReview(token!, payload.review.id, {
        accommodationId: payload.review.accommodationId,
        title: payload.title,
        content: payload.content,
        rating: payload.rating,
        imageUrl: payload.review.imageUrl,
      }),
    onSuccess: async () => {
      setEditing(null)
      await queryClient.invalidateQueries({ queryKey: ['guest-reviews'] })
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteReview(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['guest-reviews'] }),
  })

  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'Guest') return <Navigate to="/dashboard" replace />

  return (
    <section className="page-stack">
      <div className="page-heading">
        <span className="eyebrow">Review center</span>
        <h1>Your review history</h1>
        <p>Edited reviews return to moderation, matching real product approval flows.</p>
      </div>
      <div className="review-board">
        {reviews.data?.map((review) => (
          <article className="review-card" key={review.id}>
            <div>
              <span className={`badge ${review.status.toLowerCase()}`}>{statusLabel(review.status)}</span>
              <h3>{review.title}</h3>
              <p>{review.content}</p>
              <small>{review.accommodationName} - {review.rating}/5</small>
            </div>
            <div className="row-actions">
              <button className="ghost-button" type="button" onClick={() => setEditing(review)}>Edit</button>
              <button className="ghost-button danger" type="button" onClick={() => remove.mutate(review.id)}>Delete</button>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <div className="drawer-backdrop" onClick={() => setEditing(null)}>
          <form className="modal-card" onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            save.mutate({
              review: editing,
              title: String(form.get('title')),
              content: String(form.get('content')),
              rating: Number(form.get('rating')),
            })
          }} onClick={(event) => event.stopPropagation()}>
            <h2>Edit review</h2>
            <label>Title<input name="title" defaultValue={editing.title} /></label>
            <label>Content<textarea name="content" rows={5} defaultValue={editing.content} /></label>
            <label>Rating<input name="rating" type="number" min={1} max={5} defaultValue={editing.rating} /></label>
            <button className="primary-action tall" type="submit">Save</button>
          </form>
        </div>
      )}
    </section>
  )
}
