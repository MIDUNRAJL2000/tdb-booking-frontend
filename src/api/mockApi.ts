import { addDays, hasStarted, istDateTimeToIso, todayIst } from '../lib/format'
import { nameSchema, phoneSchema, ticketsSchema } from '../lib/validation'
import {
  ApiError,
  type Booking,
  type CreateBookingRequest,
  type MockApiConfig,
  type Slot,
  type Temple,
} from './types'

const DAYS = 7
const SLOT_TIMES = ['06:00', '09:00', '12:00', '16:00', '19:00']

const temples: Temple[] = [
  { id: 'sabarimala', name: 'Sabarimala Sree Dharma Sastha Temple', location: 'Pathanamthitta' },
  { id: 'guruvayur', name: 'Guruvayur Sri Krishna Temple', location: 'Thrissur' },
  { id: 'padmanabhaswamy', name: 'Sree Padmanabhaswamy Temple', location: 'Thiruvananthapuram' },
]

const defaultConfig: MockApiConfig =
  import.meta.env.MODE === 'test'
    ? { failureRate: 0, lostResponseShare: 0, minDelayMs: 0, maxDelayMs: 0 }
    : { failureRate: 0.2, lostResponseShare: 0.5, minDelayMs: 200, maxDelayMs: 1500 }

type IdempotentEntry = { fingerprint: string; booking: Booking }

type Store = {
  slots: Slot[]
  bookings: Booking[]
  nextBookingNumber: number
  idempotency: Map<string, IdempotentEntry>
}

let config: MockApiConfig = { ...defaultConfig }
let store: Store = seed(new Date())

function seedRemaining(templeIndex: number, dayIndex: number, timeIndex: number, capacity: number) {
  if (timeIndex === 2) return 10
  if ((dayIndex + templeIndex) % 3 === 0 && timeIndex === 3) return 0
  if (timeIndex === 4 && dayIndex % 2 === 1) return 0
  return capacity - ((dayIndex * 7 + timeIndex * 3 + templeIndex * 5) % (capacity - 1))
}

function seed(now: Date): Store {
  const today = todayIst(now)
  const slots: Slot[] = []
  temples.forEach((temple, templeIndex) => {
    for (let dayIndex = 0; dayIndex < DAYS; dayIndex += 1) {
      const date = addDays(today, dayIndex)
      SLOT_TIMES.forEach((time, timeIndex) => {
        const capacity = timeIndex % 2 === 0 ? 20 : 50
        slots.push({
          id: `${temple.id}-${date}-${time.replace(':', '')}`,
          templeId: temple.id,
          date,
          startsAt: istDateTimeToIso(date, time),
          capacity,
          remaining: seedRemaining(templeIndex, dayIndex, timeIndex, capacity),
        })
      })
    }
  })
  return { slots, bookings: [], nextBookingNumber: 1, idempotency: new Map() }
}

export function configureMockApi(partial: Partial<MockApiConfig>) {
  config = { ...config, ...partial }
}

export function resetMockApi(now: Date = new Date()) {
  config = { ...defaultConfig }
  store = seed(now)
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function networkError() {
  return new ApiError('NETWORK', 'The server could not be reached. Please try again.')
}

async function simulateNetwork() {
  const { minDelayMs, maxDelayMs, failureRate } = config
  await wait(minDelayMs + Math.random() * (maxDelayMs - minDelayMs))
  if (Math.random() < failureRate) throw networkError()
}

function decideFailure() {
  if (Math.random() >= config.failureRate) return 'none'
  return Math.random() < config.lostResponseShare ? 'afterCommit' : 'beforeCommit'
}

function fingerprint({ slotId, name, phone, tickets }: CreateBookingRequest) {
  return JSON.stringify([slotId, name.trim(), phone.trim(), tickets])
}

function findSlot(slotId: string): Slot {
  const slot = store.slots.find((candidate) => candidate.id === slotId)
  if (!slot) throw new ApiError('NOT_FOUND', 'This slot does not exist.')
  return slot
}

function findTemple(templeId: string): Temple {
  const temple = temples.find((candidate) => candidate.id === templeId)
  if (!temple) throw new ApiError('NOT_FOUND', 'This temple does not exist.')
  return temple
}

function validateRequest({ name, phone, tickets }: CreateBookingRequest) {
  if (!nameSchema.safeParse(name).success) {
    throw new ApiError('VALIDATION', 'Name must be 2 to 60 characters.')
  }
  if (!phoneSchema.safeParse(phone).success) {
    throw new ApiError('VALIDATION', 'Phone must be a 10-digit mobile number starting with 6 to 9.')
  }
  if (!ticketsSchema.safeParse(tickets).success) {
    throw new ApiError('VALIDATION', 'Tickets must be a whole number from 1 to 10.')
  }
}

export async function getTemples(): Promise<Temple[]> {
  await simulateNetwork()
  return structuredClone(temples)
}

export async function getSlots(templeId: string, date: string): Promise<Slot[]> {
  await simulateNetwork()
  findTemple(templeId)
  const slots = store.slots
    .filter((slot) => slot.templeId === templeId && slot.date === date)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  return structuredClone(slots)
}

export async function createBooking(request: CreateBookingRequest): Promise<Booking> {
  const { minDelayMs, maxDelayMs } = config
  await wait(minDelayMs + Math.random() * (maxDelayMs - minDelayMs))
  const failure = decideFailure()
  if (failure === 'beforeCommit') throw networkError()
  const booking = commitBooking(request)
  if (failure === 'afterCommit') throw networkError()
  return booking
}

function commitBooking(request: CreateBookingRequest): Booking {
  const { idempotencyKey } = request
  const existing = idempotencyKey ? store.idempotency.get(idempotencyKey) : undefined
  if (existing) {
    if (existing.fingerprint !== fingerprint(request)) {
      throw new ApiError(
        'IDEMPOTENCY_CONFLICT',
        'This request key was already used for a different booking.',
      )
    }
    return structuredClone(existing.booking)
  }
  validateRequest(request)
  const slot = findSlot(request.slotId)
  if (hasStarted(slot.startsAt)) {
    throw new ApiError('SLOT_STARTED', 'This darshan slot has already started.')
  }
  if (slot.remaining === 0) throw new ApiError('SLOT_FULL', 'This slot is full.')
  if (request.tickets > slot.remaining) {
    throw new ApiError('NOT_ENOUGH_TICKETS', `Only ${slot.remaining} tickets are left.`)
  }
  slot.remaining -= request.tickets
  const booking: Booking = {
    id: `BK${String(store.nextBookingNumber).padStart(5, '0')}`,
    slotId: slot.id,
    templeId: slot.templeId,
    templeName: findTemple(slot.templeId).name,
    date: slot.date,
    startsAt: slot.startsAt,
    name: request.name.trim(),
    phone: request.phone.trim(),
    tickets: request.tickets,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  }
  store.nextBookingNumber += 1
  store.bookings.push(booking)
  if (idempotencyKey) {
    store.idempotency.set(idempotencyKey, { fingerprint: fingerprint(request), booking })
  }
  return structuredClone(booking)
}

export async function getBookings(phone: string): Promise<Booking[]> {
  await simulateNetwork()
  const bookings = store.bookings
    .filter((booking) => booking.phone === phone.trim())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
  return structuredClone(bookings)
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  await simulateNetwork()
  const booking = store.bookings.find((candidate) => candidate.id === bookingId)
  if (!booking) throw new ApiError('NOT_FOUND', 'This booking does not exist.')
  if (booking.status === 'cancelled') {
    throw new ApiError('ALREADY_CANCELLED', 'This booking is already cancelled.')
  }
  if (hasStarted(booking.startsAt)) {
    throw new ApiError('SLOT_STARTED', 'Darshan has started; it can no longer be cancelled.')
  }
  booking.status = 'cancelled'
  findSlot(booking.slotId).remaining += booking.tickets
  return structuredClone(booking)
}
