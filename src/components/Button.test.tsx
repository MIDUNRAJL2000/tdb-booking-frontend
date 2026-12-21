import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('calls onClick when pressed', async () => {
    const onClick = vi.fn<() => void>()
    render(<Button onClick={onClick}>Book</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Book' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('is disabled and busy while pending', async () => {
    const onClick = vi.fn<() => void>()
    render(
      <Button pending onClick={onClick}>
        Book
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Book' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('defaults to type button so it never submits a form by accident', () => {
    render(<Button>Book</Button>)
    expect(screen.getByRole('button', { name: 'Book' })).toHaveAttribute('type', 'button')
  })
})
