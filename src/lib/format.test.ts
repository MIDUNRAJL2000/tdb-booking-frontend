import { describe, expect, it } from 'vitest'
import {
  addDays,
  bookableDates,
  formatDate,
  formatDateKey,
  formatTime,
  hasStarted,
  istDateTimeToIso,
  todayIst,
} from './format'

describe('format', () => {
  it('formats a UTC timestamp as an IST date', () => {
    expect(formatDate('2026-12-20T20:00:00Z', 'en')).toBe('Mon, 21 Dec')
  })

  it('formats a UTC timestamp as an IST time', () => {
    expect(formatTime('2026-12-21T00:30:00Z', 'en')).toMatch(/^6:00\s?am$/i)
  })

  it('formats times in Malayalam', () => {
    expect(formatTime('2026-12-21T00:30:00Z', 'ml')).not.toBe(
      formatTime('2026-12-21T00:30:00Z', 'en'),
    )
  })

  it('formats a date key without shifting the day', () => {
    expect(formatDateKey('2026-12-21', 'en')).toBe('Mon, 21 Dec')
  })

  it('converts an IST date and time to an ISO UTC string', () => {
    expect(istDateTimeToIso('2026-12-21', '06:00')).toBe('2026-12-21T00:30:00.000Z')
  })

  it('returns the IST calendar day even when UTC is still the previous day', () => {
    expect(todayIst(new Date('2026-12-20T19:00:00Z'))).toBe('2026-12-21')
  })

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
  })

  it('lists today and the next six days as bookable', () => {
    const dates = bookableDates('2026-12-28')
    expect(dates).toHaveLength(7)
    expect(dates[0]).toBe('2026-12-28')
    expect(dates[6]).toBe('2027-01-03')
  })

  it('treats a slot as started from its start time onwards', () => {
    const startsAt = '2026-12-21T00:30:00.000Z'
    expect(hasStarted(startsAt, new Date('2026-12-21T00:29:59Z'))).toBe(false)
    expect(hasStarted(startsAt, new Date('2026-12-21T00:30:00Z'))).toBe(true)
  })
})
