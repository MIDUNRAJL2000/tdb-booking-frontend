export type Temple = { id: string; name: string; location: string }

export type Slot = {
  id: string
  templeId: string
  date: string
  startsAt: string
  capacity: number
  remaining: number
}

export type CreateBookingRequest = {
  slotId: string
  name: string
  phone: string
  tickets: number
  idempotencyKey?: string
}

export type BookingStatus = 'confirmed' | 'cancelled'

export type Booking = {
  id: string
  slotId: string
  templeId: string
  templeName: string
  date: string
  startsAt: string
  name: string
  phone: string
  tickets: number
  status: BookingStatus
  createdAt: string
}

export type ApiErrorCode =
  | 'NETWORK'
  | 'SLOT_FULL'
  | 'SLOT_STARTED'
  | 'NOT_ENOUGH_TICKETS'
  | 'NOT_FOUND'
  | 'ALREADY_CANCELLED'
  | 'VALIDATION'
  | 'IDEMPOTENCY_CONFLICT'

export class ApiError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

export type MockApiConfig = {
  failureRate: number
  lostResponseShare: number
  minDelayMs: number
  maxDelayMs: number
}
