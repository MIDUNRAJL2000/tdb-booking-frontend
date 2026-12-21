import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureMockApi, createBooking, getBookings, getSlots, resetMockApi } from './mockApi'

const NOW = new Date('2026-12-21T05:00:00Z')
const SLOT = 'sabarimala-2026-12-21-1200'
const request = {
  slotId: SLOT,
  name: 'Anil Kumar',
  phone: '9876543210',
  tickets: 3,
  idempotencyKey: 'key-1',
}

async function noonRemaining() {
  const slots = await getSlots('sabarimala', '2026-12-21')
  return slots.find((slot) => slot.id === SLOT)?.remaining
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  resetMockApi(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('createBooking idempotency', () => {
  it('returns the existing booking for a repeated key and releases tickets once', async () => {
    const first = await createBooking(request)
    const second = await createBooking({ ...request, name: ' Anil Kumar ' })
    expect(second.id).toBe(first.id)
    expect(await getBookings(request.phone)).toHaveLength(1)
    expect(await noonRemaining()).toBe(7)
  })

  it('rejects a repeated key with a different payload', async () => {
    await createBooking(request)
    await expect(createBooking({ ...request, tickets: 4 })).rejects.toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    })
    expect(await noonRemaining()).toBe(7)
  })

  it('saves the booking before failing when the response is lost', async () => {
    configureMockApi({ failureRate: 1, lostResponseShare: 1 })
    await expect(createBooking(request)).rejects.toMatchObject({ code: 'NETWORK' })
    configureMockApi({ failureRate: 0 })
    expect(await getBookings(request.phone)).toHaveLength(1)
    const retried = await createBooking(request)
    expect(retried.id).toBe('BK00001')
    expect(await noonRemaining()).toBe(7)
  })

  it('saves nothing when the failure happens before the commit', async () => {
    configureMockApi({ failureRate: 1, lostResponseShare: 0 })
    await expect(createBooking(request)).rejects.toMatchObject({ code: 'NETWORK' })
    configureMockApi({ failureRate: 0 })
    expect(await getBookings(request.phone)).toHaveLength(0)
    expect(await noonRemaining()).toBe(10)
  })
})
