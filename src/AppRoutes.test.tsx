import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './AppRoutes'
import { renderWithProviders } from './test/render'

describe('AppRoutes', () => {
  it('shows the booking page at the root', () => {
    renderWithProviders(<AppRoutes />)
    expect(screen.getByRole('heading', { name: 'Book darshan tickets' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Book' })).toHaveAttribute('aria-current', 'page')
  })

  it('navigates to my bookings from the header', async () => {
    const { user } = renderWithProviders(<AppRoutes />)
    await user.click(screen.getByRole('link', { name: 'My bookings' }))
    expect(screen.getByRole('heading', { name: 'My bookings' })).toBeInTheDocument()
  })
})
