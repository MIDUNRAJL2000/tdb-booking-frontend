import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureMockApi, resetMockApi } from '../../api/mockApi'
import { AppRoutes } from '../../AppRoutes'
import { formatTime } from '../../lib/format'
import { renderWithProviders } from '../../test/render'

const NOW = new Date('2026-12-21T05:00:00Z')
const NOON = '2026-12-21T06:30:00Z'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  resetMockApi(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

type User = ReturnType<typeof renderWithProviders>['user']

async function tabTo(user: User, target: HTMLElement) {
  for (let step = 0; step < 40 && document.activeElement !== target; step += 1) {
    await user.tab()
  }
  expect(target).toHaveFocus()
}

async function renderApp() {
  const view = renderWithProviders(<AppRoutes />)
  await screen.findByRole('list', { name: 'Available slots' })
  return view
}

async function bookWithKeyboard(user: User) {
  await tabTo(user, screen.getByRole('button', { name: /12:00 pm, 10 left/i }))
  await user.keyboard('{Enter}')
  await tabTo(user, screen.getByLabelText('Full name'))
  await user.keyboard('Anil Kumar')
  await user.tab()
  await user.keyboard('9876543210')
  await user.tab()
  await user.keyboard('{Backspace}2')
  await tabTo(user, screen.getByRole('button', { name: 'Book' }))
  await user.keyboard('{Enter}')
}

describe('Booking accessibility', () => {
  it('names slot buttons with time and availability separated', async () => {
    await renderApp()
    expect(screen.getByRole('button', { name: /^12:00 pm, 10 left$/i })).toBeInTheDocument()
  })

  it('books with the keyboard only and moves focus to the success heading', async () => {
    const { user } = await renderApp()
    await bookWithKeyboard(user)
    const heading = await screen.findByRole('heading', { name: 'Booking confirmed' })
    expect(heading).toHaveFocus()
    const status = screen.getByRole('status')
    expect(status).toContainElement(heading)
    expect(status).toHaveTextContent('Your booking ID is BK00001.')
  })

  it('announces a booking error in an alert', async () => {
    const { user } = await renderApp()
    configureMockApi({ failureRate: 1 })
    await bookWithKeyboard(user)
    expect(await screen.findByText(/Could not complete the booking/)).toHaveAttribute(
      'role',
      'alert',
    )
  })

  it('finds every booking field by its label', async () => {
    const { user } = await renderApp()
    await user.click(screen.getByRole('button', { name: /12:00 pm/i }))
    for (const label of ['Temple', 'Date', 'Full name', 'Mobile number', 'Number of tickets']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
  })

  it('switches to Malayalam, formats times in ml-IN and remembers the choice', async () => {
    const { user, unmount } = await renderApp()
    await user.click(screen.getByRole('button', { name: 'മലയാളം' }))
    expect(screen.getByRole('button', { name: 'മലയാളം' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement).toHaveAttribute('lang', 'ml')
    expect(screen.getByLabelText('ക്ഷേത്രം')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'എന്റെ ബുക്കിംഗുകൾ' })).toBeInTheDocument()
    const noon = screen.getByRole('button', { name: `${formatTime(NOON, 'ml')}, 10 ബാക്കി` })
    await user.click(noon)
    for (const label of ['പൂർണ്ണ നാമം', 'മൊബൈൽ നമ്പർ', 'ടിക്കറ്റുകളുടെ എണ്ണം']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    expect(screen.getAllByRole('button', { name: 'ബുക്ക് ചെയ്യുക' }).length).toBeGreaterThan(0)
    unmount()
    renderWithProviders(<AppRoutes />)
    expect(await screen.findByLabelText('ക്ഷേത്രം')).toBeInTheDocument()
    expect(localStorage.getItem('locale')).toBe('ml')
  })
})
