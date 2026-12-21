import { afterEach, describe, expect, it, vi } from 'vitest'
import { todayIst } from '../lib/format'
import {
  cancelBooking,
  configureMockApi,
  createBooking,
  getBookings,
  getSlots,
  getTemples,
  resetMockApi,
} from './mockApi'
import { ApiError, type Slot } from './types'

const NOW = new Date('2026-12-21T05:00:00Z')
const today = todayIst(NOW)
const request = { name: 'Anil Kumar', phone: '9876543210', tickets: 3 }

function isOpenWithTen(slot: Slot) {
  return slot.remaining === 10 && new Date(slot.startsAt) > NOW
}

function useFixedClock() {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  resetMockApi(NOW)
}

afterEach(() => {
  vi.useRealTimers()
})

describe('mockApi', () => {
  it('seeds at least three temples', async () => {
    expect((await getTemples()).length).toBeGreaterThanOrEqual(3)
  })

  it('seeds slots for the next seven days with full and started slots', async () => {
    useFixedClock()
    const temples = await getTemples()
    for (const temple of temples) {
      const days = await Promise.all(
        Array.from({ length: 7 }, (_, index) =>
          getSlots(
            temple.id,
            new Date(NOW.getTime() + index * 86_400_000).toISOString().slice(0, 10),
          ),
        ),
      )
      expect(days.every((slots) => slots.length > 0)).toBe(true)
      expect(days.flat().some((slot) => slot.remaining === 0)).toBe(true)
      expect(days[0].some((slot) => new Date(slot.startsAt) <= NOW)).toBe(true)
    }
  })

  it('returns slots sorted by start time', async () => {
    useFixedClock()
    const slots = await getSlots('guruvayur', today)
    const starts = slots.map((slot) => slot.startsAt)
    expect(starts).toEqual([...starts].sort())
  })

  it('books tickets and reduces the remaining count', async () => {
    useFixedClock()
    const slot = (await getSlots('guruvayur', today)).find(isOpenWithTen)!
    const booking = await createBooking({ ...request, slotId: slot.id, idempotencyKey: 'key-1' })
    expect(booking.status).toBe('confirmed')
    const after = (await getSlots('guruvayur', today)).find(
      (candidate) => candidate.id === slot.id,
    )!
    expect(after.remaining).toBe(7)
  })

  it('rejects started, full and over-limit bookings', async () => {
    useFixedClock()
    const slots = await getSlots('sabarimala', today)
    const started = slots.find((slot) => new Date(slot.startsAt) <= NOW)!
    const full = (await getSlots('sabarimala', today)).find(
      (slot) => slot.remaining === 0 && new Date(slot.startsAt) > NOW,
    )!
    const open = slots.find(isOpenWithTen)!
    await expect(
      createBooking({ ...request, slotId: started.id, idempotencyKey: 'key-1' }),
    ).rejects.toMatchObject({
      code: 'SLOT_STARTED',
    })
    await expect(
      createBooking({ ...request, slotId: full.id, idempotencyKey: 'key-2' }),
    ).rejects.toMatchObject({
      code: 'SLOT_FULL',
    })
    await createBooking({ ...request, slotId: open.id, tickets: 8, idempotencyKey: 'key-3' })
    await expect(
      createBooking({ ...request, slotId: open.id, tickets: 3, idempotencyKey: 'key-4' }),
    ).rejects.toMatchObject({
      code: 'NOT_ENOUGH_TICKETS',
    })
  })

  it('lists bookings for a phone and cancels them, releasing tickets', async () => {
    useFixedClock()
    const slot = (await getSlots('padmanabhaswamy', today)).find(isOpenWithTen)!
    const booking = await createBooking({ ...request, slotId: slot.id, idempotencyKey: 'key-1' })
    expect(await getBookings('9876543210')).toHaveLength(1)
    expect(await getBookings('9000000000')).toHaveLength(0)
    const cancelled = await cancelBooking(booking.id)
    expect(cancelled.status).toBe('cancelled')
    const after = (await getSlots('padmanabhaswamy', today)).find(
      (candidate) => candidate.id === slot.id,
    )!
    expect(after.remaining).toBe(10)
    await expect(cancelBooking(booking.id)).rejects.toMatchObject({ code: 'ALREADY_CANCELLED' })
  })

  it('fails with a network error at the configured rate', async () => {
    configureMockApi({ failureRate: 1 })
    await expect(getTemples()).rejects.toBeInstanceOf(ApiError)
  })
})
