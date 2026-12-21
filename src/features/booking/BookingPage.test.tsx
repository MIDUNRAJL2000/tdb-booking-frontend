import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureMockApi, createBooking, resetMockApi } from '../../api/mockApi'
import { renderWithProviders } from '../../test/render'
import { BookingPage } from './BookingPage'

const NOW = new Date('2026-12-21T05:00:00Z')
const NOON_SLOT = 'sabarimala-2026-12-21-1200'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  resetMockApi(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

async function renderPage() {
  const view = renderWithProviders(<BookingPage />)
  await screen.findByRole('list', { name: 'Available slots' })
  return view
}

async function openNoonSlot() {
  const view = await renderPage()
  await view.user.click(screen.getByRole('button', { name: /12:00 pm/i }))
  return view
}

async function fillForm(
  user: Awaited<ReturnType<typeof renderPage>>['user'],
  values: { name: string; phone: string; tickets: string },
) {
  await user.type(screen.getByLabelText('Full name'), values.name)
  await user.type(screen.getByLabelText('Mobile number'), values.phone)
  await user.clear(screen.getByLabelText('Number of tickets'))
  await user.type(screen.getByLabelText('Number of tickets'), values.tickets)
}

describe('BookingPage', () => {
  it('shows the slots of the chosen temple and date with IST time and remaining tickets', async () => {
    await renderPage()
    expect(screen.getByLabelText('Temple')).toHaveValue('sabarimala')
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-21')
    expect(screen.getByRole('button', { name: /^12:00 pm, 10 left$/i })).toBeEnabled()
  })

  it('limits the date picker to today and the next six days in IST', async () => {
    await renderPage()
    expect(screen.getByLabelText('Date')).toHaveAttribute('min', '2026-12-21')
    expect(screen.getByLabelText('Date')).toHaveAttribute('max', '2026-12-27')
  })

  it('shows slots of another temple when the temple changes', async () => {
    const { user } = await renderPage()
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    expect(await screen.findByRole('button', { name: /^12:00 pm, 10 left$/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Temple')).toHaveValue('guruvayur')
  })

  it('disables full and started slots and shows the reason', async () => {
    await renderPage()
    expect(screen.getByRole('button', { name: /^6:00 am, Started$/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /^9:00 am, Started$/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /^4:00 pm, Full$/i })).toBeDisabled()
  })

  it('books 3 tickets in a slot with 10 left and then shows 7 left', async () => {
    const { user } = await openNoonSlot()
    await fillForm(user, { name: 'Anil Kumar', phone: '9876543210', tickets: '3' })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Booking confirmed' })).toHaveTextContent(
      'Your booking ID is BK00001.',
    )
    expect(await screen.findByRole('button', { name: /^12:00 pm, 7 left$/i })).toBeInTheDocument()
  })

  it('shows field messages for an invalid name and phone', async () => {
    const { user } = await openNoonSlot()
    await fillForm(user, { name: ' A ', phone: '5123456789', tickets: '1' })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText('Enter your name (2 to 60 characters).')).toBeInTheDocument()
    expect(
      screen.getByText('Enter a 10-digit mobile number starting with 6, 7, 8 or 9.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true')
  })

  it('blocks more tickets than remain in the slot', async () => {
    const { user } = await openNoonSlot()
    expect(screen.getByLabelText('Number of tickets')).toHaveAttribute('max', '10')
    await fillForm(user, { name: 'Anil Kumar', phone: '9876543210', tickets: '11' })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText('Choose between 1 and 10 tickets.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Booking confirmed' })).not.toBeInTheDocument()
  })

  it('shows the error and keeps the values when booking fails', async () => {
    const { user } = await openNoonSlot()
    await fillForm(user, { name: 'Anil Kumar', phone: '9876543210', tickets: '2' })
    configureMockApi({ failureRate: 1 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText(/Could not complete the booking/)).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveValue('Anil Kumar')
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(2)
  })

  it('shows the error and refreshes slots when the slot fills before submit', async () => {
    const { user } = await openNoonSlot()
    await createBooking({
      slotId: NOON_SLOT,
      name: 'Other',
      phone: '9000000000',
      tickets: 10,
      idempotencyKey: 'other-device',
    })
    await fillForm(user, { name: 'Anil Kumar', phone: '9876543210', tickets: '3' })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This slot is full.')
    expect(await screen.findByRole('button', { name: /^12:00 pm, Full$/i })).toBeDisabled()
  })

  it('clears the selected slot when the date changes', async () => {
    await openNoonSlot()
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-22' } })
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
    const list = await screen.findByRole('list', { name: 'Available slots' })
    expect(within(list).getByRole('button', { name: /12:00 pm/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('clears the booking confirmation when the temple changes', async () => {
    const { user } = await openNoonSlot()
    await fillForm(user, { name: 'Anil Kumar', phone: '9876543210', tickets: '1' })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    expect(screen.queryByRole('heading', { name: 'Booking confirmed' })).not.toBeInTheDocument()
  })

  it('shows an error with Retry when slots fail to load', async () => {
    const { user } = await renderPage()
    configureMockApi({ failureRate: 1 })
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-23' } })
    expect(await screen.findByText('Could not load slots.')).toBeInTheDocument()
    configureMockApi({ failureRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('list', { name: 'Available slots' })).toBeInTheDocument()
  })

  it('shows an error with Retry when temples fail to load', async () => {
    configureMockApi({ failureRate: 1 })
    const { user } = renderWithProviders(<BookingPage />)
    expect(await screen.findByText('Could not load temples.')).toBeInTheDocument()
    configureMockApi({ failureRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByLabelText('Temple')).toBeInTheDocument()
  })

  it('shows loading skeletons, then an empty state when a date has no slots', async () => {
    resetMockApi(new Date('2026-12-10T05:00:00Z'))
    renderWithProviders(<BookingPage />)
    expect(screen.getByText('Loading')).toBeInTheDocument()
    fireEvent.change(await screen.findByLabelText('Date'), { target: { value: '2026-12-27' } })
    expect(await screen.findByText('No slots on this date')).toBeInTheDocument()
  })
})
