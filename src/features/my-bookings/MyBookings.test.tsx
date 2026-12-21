import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as mockApi from '../../api/mockApi'
import { ApiError, type Booking } from '../../api/types'
import { renderWithProviders } from '../../test/render'
import { MyBookingsPage } from './MyBookingsPage'

const PHONE = '9876543210'

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'BK00001',
    slotId: 'guruvayur-2026-12-22-0600',
    templeId: 'guruvayur',
    templeName: 'Guruvayur Sri Krishna Temple',
    date: '2026-12-22',
    startsAt: '2026-12-22T00:30:00.000Z',
    name: 'Anil Kumar',
    phone: PHONE,
    tickets: 3,
    status: 'confirmed',
    createdAt: '2026-12-21T05:00:00.000Z',
    ...overrides,
  }
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-21T05:00:00Z'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function renderPage(route = `/my-bookings?phone=${PHONE}`) {
  return renderWithProviders(<MyBookingsPage />, { route })
}

describe('MyBookingsPage', () => {
  it('lists bookings with temple, IST date and time, tickets and status', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([booking()])
    renderPage()
    const item = await screen.findByRole('listitem')
    expect(within(item).getByText('Guruvayur Sri Krishna Temple')).toBeInTheDocument()
    expect(item).toHaveTextContent('Tue, 22 Dec')
    expect(item).toHaveTextContent(/6:00\s?am/i)
    expect(item).toHaveTextContent('3 tickets')
    expect(within(item).getByText('Confirmed')).toBeInTheDocument()
  })

  it('looks up bookings from a valid phone and rejects an invalid one', async () => {
    const getBookings = vi.spyOn(mockApi, 'getBookings').mockResolvedValue([booking()])
    const { user } = renderPage('/my-bookings')
    await user.type(screen.getByLabelText('Mobile number'), '12345')
    await user.click(screen.getByRole('button', { name: 'Find bookings' }))
    expect(screen.getByText(/10-digit mobile number/)).toBeInTheDocument()
    expect(getBookings).not.toHaveBeenCalled()
    await user.clear(screen.getByLabelText('Mobile number'))
    await user.type(screen.getByLabelText('Mobile number'), PHONE)
    await user.click(screen.getByRole('button', { name: 'Find bookings' }))
    expect(await screen.findByRole('listitem')).toBeInTheDocument()
    expect(getBookings).toHaveBeenCalledWith(PHONE)
  })

  it('shows the booking as cancelled before the cancel call resolves', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([booking()])
    vi.spyOn(mockApi, 'cancelBooking').mockReturnValue(new Promise(() => {}))
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Cancel this booking?' })
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel' }))
    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('keeps the booking when the dialog is dismissed', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([booking()])
    const cancelBooking = vi.spyOn(mockApi, 'cancelBooking')
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    await user.click(screen.getByRole('button', { name: 'Keep booking' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(cancelBooking).not.toHaveBeenCalled()
  })

  it('keeps Tab inside the dialog and returns focus to the trigger on close', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([booking()])
    const { user } = renderPage()
    const trigger = await screen.findByRole('button', { name: 'Cancel booking' })
    await user.click(trigger)
    const keep = screen.getByRole('button', { name: 'Keep booking' })
    const confirm = screen.getByRole('button', { name: 'Yes, cancel' })
    expect(keep).toHaveFocus()
    await user.tab()
    expect(confirm).toHaveFocus()
    await user.tab()
    expect(keep).toHaveFocus()
    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('rolls back only the failed booking when two cancels overlap', async () => {
    const second = booking({ id: 'BK00002' })
    let serverSecondStatus: Booking['status'] = 'confirmed'
    vi.spyOn(mockApi, 'getBookings').mockImplementation(() =>
      Promise.resolve([booking(), { ...second, status: serverSecondStatus }]),
    )
    let rejectFirst: (error: Error) => void = () => {}
    vi.spyOn(mockApi, 'cancelBooking').mockImplementation((id) => {
      if (id === 'BK00001') {
        return new Promise((_resolve, reject) => {
          rejectFirst = reject
        })
      }
      serverSecondStatus = 'cancelled'
      return Promise.resolve({ ...second, status: 'cancelled' })
    })
    const { user } = renderPage()
    const [firstCancel] = await screen.findAllByRole('button', { name: 'Cancel booking' })
    await user.click(firstCancel!)
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }))
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }))
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }))
    rejectFirst(new ApiError('NETWORK', 'down'))
    const items = screen.getAllByRole('listitem')
    expect(await within(items[0]!).findByText('Confirmed')).toBeInTheDocument()
    expect(within(items[1]!).getByText('Cancelled')).toBeInTheDocument()
  })

  it('restores the booking and shows an error when cancel fails', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([booking()])
    vi.spyOn(mockApi, 'cancelBooking').mockRejectedValue(new ApiError('NETWORK', 'down'))
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('It has been restored')
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeEnabled()
  })

  it('shows the reason and no cancel action once darshan has started', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([
      booking({ startsAt: '2026-12-21T04:30:00.000Z' }),
    ])
    renderPage()
    expect(
      await screen.findByText('Darshan has started; it can no longer be cancelled'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('has no cancel action for an already cancelled booking', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([booking({ status: 'cancelled' })])
    renderPage()
    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('shows an empty state with a link to book', async () => {
    vi.spyOn(mockApi, 'getBookings').mockResolvedValue([])
    renderPage()
    expect(await screen.findByText('No bookings yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Book' })).toHaveAttribute('href', '/')
  })

  it('shows an error with Retry when lookup fails', async () => {
    const getBookings = vi
      .spyOn(mockApi, 'getBookings')
      .mockRejectedValueOnce(new ApiError('NETWORK', 'down'))
      .mockResolvedValue([booking()])
    const { user } = renderPage()
    expect(await screen.findByText('Could not load your bookings.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('listitem')).toBeInTheDocument()
    expect(getBookings).toHaveBeenCalledTimes(2)
  })
})
