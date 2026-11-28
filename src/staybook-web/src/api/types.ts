export type UserRole = 'Guest' | 'Host' | 'Admin'
export type AccommodationType = 'Hotel' | 'Apartment' | 'Hostel' | 'Villa' | 'Cabin'
export type ReservationStatus = 'Created' | 'Approved' | 'Cancelled' | 'Finished'
export type ReviewStatus = 'Created' | 'Approved' | 'Rejected'

export type User = {
  id: string
  username: string
  firstName: string
  lastName: string
  email: string
  birthDate: string
  gender: string
  role: UserRole
  createdAt: string
}

export type Accommodation = {
  id: string
  hostId: string
  hostName: string
  name: string
  type: AccommodationType
  description: string
  address: string
  city: string
  pricePerNight: number
  maxGuests: number
  imageUrl: string
  datePosted: string
  isAvailable: boolean
  averageRating: number
  reviewCount: number
}

export type Reservation = {
  id: string
  accommodationId: string
  accommodationName: string
  accommodationCity: string
  accommodationImageUrl: string
  guestId: string
  guestName: string
  checkIn: string
  checkOut: string
  guestCount: number
  totalPrice: number
  status: ReservationStatus
  createdAt: string
}

export type Review = {
  id: string
  accommodationId: string
  accommodationName: string
  reviewerId: string
  reviewerName: string
  title: string
  content: string
  rating: number
  imageUrl?: string
  status: ReviewStatus
  createdAt: string
}

export type Dashboard = {
  users: number
  accommodations: number
  reservations: number
  pendingReviews: number
  revenue: number
  topCities: Array<{ city: string; properties: number; averagePrice: number; averageRating: number }>
  recentReservations: Reservation[]
}

export type AuthResponse = {
  token: string
  user: User
}

export type LoginRequest = {
  username: string
  password: string
}

export type RegisterRequest = LoginRequest & {
  firstName: string
  lastName: string
  email: string
  birthDate: string
  gender: string
}

export type AccommodationRequest = {
  name: string
  type: AccommodationType
  description: string
  address: string
  city: string
  pricePerNight: number
  maxGuests: number
  imageUrl: string
  isAvailable: boolean
}

export type ReservationRequest = {
  accommodationId: string
  checkIn: string
  checkOut: string
  guestCount: number
}

export type ReviewRequest = {
  accommodationId: string
  title: string
  content: string
  rating: number
  imageUrl?: string
}
