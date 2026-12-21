import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErrorState } from './ErrorState'
import { Field } from './Field'
import { LiveRegion } from './LiveRegion'
import { Skeleton } from './Skeleton'

describe('shared states', () => {
  it('shows an error with a working Retry action', async () => {
    const onRetry = vi.fn<() => void>()
    render(<ErrorState message="Could not load slots." onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load slots.')
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('announces loading in the skeleton', () => {
    render(<Skeleton />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('ties a field error to its input', () => {
    render(
      <Field label="Full name" error="Enter your name">
        {(props) => <input {...props} />}
      </Field>,
    )
    const input = screen.getByLabelText('Full name')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Enter your name')
  })

  it('renders live region text politely', () => {
    render(<LiveRegion message="Booking confirmed" />)
    expect(screen.getByRole('status')).toHaveTextContent('Booking confirmed')
  })
})
