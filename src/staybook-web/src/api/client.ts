import type {
  Accommodation,
  AccommodationRequest,
  AccommodationType,
  AuthResponse,
  Dashboard,
  LoginRequest,
  RegisterRequest,
  Reservation,
  ReservationRequest,
  ReservationStatus,
  Review,
  ReviewRequest,
  ReviewStatus,
  User,
  UserRole,
} from './types'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new ApiError(payload?.message ?? `Request failed with ${response.status}`, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export const api = {
  login: (payload: LoginRequest) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload: RegisterRequest) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: (token: string) => request<User>('/api/me', {}, token),
  updateMe: (token: string, payload: Partial<User> & { newPassword?: string }) =>
    request<User>('/api/me', { method: 'PUT', body: JSON.stringify(payload) }, token),

  accommodations: (params: {
    search?: string
    city?: string
    type?: AccommodationType | ''
    minPrice?: string
    maxPrice?: string
    sort?: string
  }) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') query.set(key, String(value))
    })
    return request<Accommodation[]>(`/api/catalog/accommodations?${query}`)
  },
  accommodationDetails: (id: string) =>
    request<{ accommodation: Accommodation; reviews: Review[] }>(`/api/catalog/accommodations/${id}`),

  guestReservations: (token: string, status?: ReservationStatus | '') =>
    request<Reservation[]>(`/api/guest/reservations${status ? `?status=${status}` : ''}`, {}, token),
  createReservation: (token: string, payload: ReservationRequest) =>
    request<Reservation>('/api/guest/reservations', { method: 'POST', body: JSON.stringify(payload) }, token),
  cancelReservation: (token: string, id: string) =>
    request<Reservation>(`/api/guest/reservations/${id}/cancel`, { method: 'POST' }, token),
  guestReviews: (token: string) => request<Review[]>('/api/guest/reviews', {}, token),
  createReview: (token: string, payload: ReviewRequest) =>
    request<Review>('/api/guest/reviews', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateReview: (token: string, id: string, payload: ReviewRequest) =>
    request<Review>(`/api/guest/reviews/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token),
  deleteReview: (token: string, id: string) => request<void>(`/api/guest/reviews/${id}`, { method: 'DELETE' }, token),

  hostAccommodations: (token: string) => request<Accommodation[]>('/api/host/accommodations', {}, token),
  createAccommodation: (token: string, payload: AccommodationRequest) =>
    request<Accommodation>('/api/host/accommodations', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateAccommodation: (token: string, id: string, payload: AccommodationRequest) =>
    request<Accommodation>(`/api/host/accommodations/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token),
  deleteAccommodation: (token: string, id: string) =>
    request<void>(`/api/host/accommodations/${id}`, { method: 'DELETE' }, token),

  adminDashboard: (token: string) => request<Dashboard>('/api/admin/dashboard', {}, token),
  adminUsers: (token: string, params: { search?: string; role?: UserRole | '' }) => {
    const query = new URLSearchParams()
    if (params.search) query.set('search', params.search)
    if (params.role) query.set('role', params.role)
    return request<User[]>(`/api/admin/users?${query}`, {}, token)
  },
  createHost: (token: string, payload: RegisterRequest) =>
    request<User>('/api/admin/hosts', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateUser: (token: string, id: string, payload: Partial<User> & { newPassword?: string }) =>
    request<User>(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token),
  deleteUser: (token: string, id: string) => request<void>(`/api/admin/users/${id}`, { method: 'DELETE' }, token),
  adminAccommodations: (token: string) => request<Accommodation[]>('/api/admin/accommodations', {}, token),
  adminReservations: (token: string) => request<Reservation[]>('/api/admin/reservations', {}, token),
  updateReservationStatus: (token: string, id: string, status: ReservationStatus) =>
    request<Reservation>(`/api/admin/reservations/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }, token),
  adminReviews: (token: string) => request<Review[]>('/api/admin/reviews', {}, token),
  moderateReview: (token: string, id: string, status: ReviewStatus) =>
    request<Review>(`/api/admin/reviews/${id}/moderate`, { method: 'PUT', body: JSON.stringify({ status }) }, token),
}
