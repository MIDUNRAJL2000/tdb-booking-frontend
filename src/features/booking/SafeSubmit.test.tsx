import { fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureMockApi, getBookings, resetMockApi } from '../../api/mockApi'
import { renderWithProviders } from '../../test/render'
import { BookingPage } from './BookingPage'

const NOW = new Date('2026-12-21T05:00:00Z')
const PHONE = '9876543210'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  resetMockApi(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

async function openFilledForm() {
  const view = renderWithProviders(<BookingPage />)
  await screen.findByRole('list', { name: 'Available slots' })
  await view.user.click(screen.getByRole('button', { name: /12:00 pm/i }))
  await view.user.type(screen.getByLabelText('Full name'), 'Anil Kumar')
  await view.user.type(screen.getByLabelText('Mobile number'), PHONE)
  await view.user.clear(screen.getByLabelText('Number of tickets'))
  await view.user.type(screen.getByLabelText('Number of tickets'), '3')
  return view
}

describe('Safe booking submit', { timeout: 15000 }, () => {
  it('creates one booking when Book is clicked twice in the same tick', async () => {
    await openFilledForm()
    const book = screen.getByRole('button', { name: 'Book' })
    fireEvent.click(book)
    fireEvent.click(book)
    expect(await screen.findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument()
    expect(await getBookings(PHONE)).toHaveLength(1)
  })

  it('disables Book and announces progress while the booking is pending', async () => {
    configureMockApi({ minDelayMs: 50, maxDelayMs: 50 })
    const { user } = await openFilledForm()
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByRole('button', { name: 'Booking…' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Booking…')
    expect(await screen.findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument()
  })

  it('keeps the values after a failure and a retry succeeds', async () => {
    const { user } = await openFilledForm()
    configureMockApi({ failureRate: 1 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText(/Could not complete the booking/)).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveValue('Anil Kumar')
    expect(screen.getByLabelText('Mobile number')).toHaveValue(PHONE)
    configureMockApi({ failureRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument()
    expect(await getBookings(PHONE)).toHaveLength(1)
  })

  it('books once and reduces remaining once when a saved booking loses its response', async () => {
    const { user } = await openFilledForm()
    configureMockApi({ failureRate: 1, lostResponseShare: 1 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText(/Could not complete the booking/)).toBeInTheDocument()
    configureMockApi({ failureRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText('Your booking ID is BK00001.')).toBeInTheDocument()
    expect(await getBookings(PHONE)).toHaveLength(1)
    expect(await screen.findByRole('button', { name: /12:00 pm.*7 left/ })).toBeInTheDocument()
  })

  it('uses a new request key when the values change after a lost response', async () => {
    const { user } = await openFilledForm()
    configureMockApi({ failureRate: 1, lostResponseShare: 1 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText(/Could not complete the booking/)).toBeInTheDocument()
    configureMockApi({ failureRate: 0 })
    await user.clear(screen.getByLabelText('Number of tickets'))
    await user.type(screen.getByLabelText('Number of tickets'), '2')
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText('Your booking ID is BK00002.')).toBeInTheDocument()
    expect(await getBookings(PHONE)).toHaveLength(2)
  })
})
