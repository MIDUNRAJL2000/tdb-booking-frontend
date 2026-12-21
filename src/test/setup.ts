import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { resetMockApi } from '../api/mockApi'

afterEach(() => {
  cleanup()
  resetMockApi()
  localStorage.clear()
})
