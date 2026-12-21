import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { createQueryClient } from '../lib/queryClient'

export function renderWithProviders(ui: ReactElement, { route = '/' }: { route?: string } = {}) {
  const queryClient = createQueryClient()
  const user = userEvent.setup({ delay: null })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  )
  return { ...result, user, queryClient }
}
