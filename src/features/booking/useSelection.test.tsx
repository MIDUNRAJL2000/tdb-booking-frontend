import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLocation, useNavigate } from 'react-router'
import { configureMockApi, resetMockApi } from '../../api/mockApi'
import { renderWithProviders } from '../../test/render'
import { BookingPage } from './BookingPage'

const NOW = new Date('2026-12-21T05:00:00Z')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  resetMockApi(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

function HistoryProbe() {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <output aria-label="Current URL">{location.search}</output>
      <button type="button" onClick={() => navigate(-1)}>
        Go back
      </button>
    </>
  )
}

async function renderAt(route: string) {
  const view = renderWithProviders(
    <>
      <BookingPage />
      <HistoryProbe />
    </>,
    { route },
  )
  await screen.findByRole('list', { name: 'Available slots' })
  return view
}

function currentUrl() {
  return screen.getByRole('status', { name: 'Current URL' })
}

describe('shareable temple and date filters', () => {
  it('shows the temple and date from a shared link', async () => {
    await renderAt('/?temple=guruvayur&date=2026-12-23')
    expect(screen.getByLabelText('Temple')).toHaveValue('guruvayur')
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-23')
    await waitFor(() => expect(currentUrl()).toHaveTextContent('?temple=guruvayur&date=2026-12-23'))
  })

  it('fills in missing params with the first temple and today', async () => {
    await renderAt('/')
    await waitFor(() =>
      expect(currentUrl()).toHaveTextContent('?temple=sabarimala&date=2026-12-21'),
    )
  })

  it('falls back to the first temple and today for an unknown temple and an out-of-range date', async () => {
    await renderAt('/?temple=nowhere&date=2026-12-30')
    expect(screen.getByLabelText('Temple')).toHaveValue('sabarimala')
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-21')
    await waitFor(() =>
      expect(currentUrl()).toHaveTextContent('?temple=sabarimala&date=2026-12-21'),
    )
  })

  it('falls back to today for a malformed date', async () => {
    await renderAt('/?temple=guruvayur&date=tomorrow')
    expect(screen.getByLabelText('Temple')).toHaveValue('guruvayur')
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-21')
  })

  it('writes a changed temple to the URL', async () => {
    const { user } = await renderAt('/?temple=sabarimala&date=2026-12-21')
    await user.selectOptions(screen.getByLabelText('Temple'), 'padmanabhaswamy')
    await waitFor(() =>
      expect(currentUrl()).toHaveTextContent('?temple=padmanabhaswamy&date=2026-12-21'),
    )
  })

  it('keeps other query params when correcting the selection', async () => {
    await renderAt('/?ref=share&temple=nowhere')
    await waitFor(() =>
      expect(currentUrl()).toHaveTextContent('?ref=share&temple=sabarimala&date=2026-12-21'),
    )
  })

  it('keeps other query params when the selection changes', async () => {
    const { user } = await renderAt('/?ref=share&temple=sabarimala&date=2026-12-21')
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    await waitFor(() =>
      expect(currentUrl()).toHaveTextContent('?ref=share&temple=guruvayur&date=2026-12-21'),
    )
  })

  it('restores the previous selection on browser back', async () => {
    const { user } = await renderAt('/?temple=sabarimala&date=2026-12-21')
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    expect(await screen.findByRole('button', { name: /7:00 pm.*3 left/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Go back' }))
    expect(screen.getByLabelText('Temple')).toHaveValue('sabarimala')
    expect(await screen.findByRole('button', { name: /7:00 pm.*8 left/ })).toBeInTheDocument()
  })

  it('clears the selected slot when the selection changes', async () => {
    const { user } = await renderAt('/?temple=sabarimala&date=2026-12-21')
    await user.click(screen.getByRole('button', { name: /12:00 pm/ }))
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    await waitFor(() => expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument())
    await user.click(await screen.findByRole('button', { name: /7:00 pm.*3 left/ }))
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Go back' }))
    await screen.findByRole('button', { name: /7:00 pm.*8 left/ })
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
  })

  it('never lets a slow response for an earlier temple replace the current one', async () => {
    const { user } = await renderAt('/?temple=sabarimala&date=2026-12-21')
    configureMockApi({ minDelayMs: 300, maxDelayMs: 300 })
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0 })
    await user.selectOptions(screen.getByLabelText('Temple'), 'padmanabhaswamy')
    expect(await screen.findByRole('button', { name: /7:00 pm.*17 left/ })).toBeInTheDocument()
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)))
    expect(screen.getByRole('button', { name: /7:00 pm.*17 left/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /3 left/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Temple')).toHaveValue('padmanabhaswamy')
  })
})
