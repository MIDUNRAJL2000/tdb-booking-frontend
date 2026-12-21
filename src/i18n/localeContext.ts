import { createContext } from 'react'
import type { Locale } from '../lib/format'
import { en, type Messages } from './messages'

export type LocaleContextValue = {
  locale: Locale
  t: Messages
  setLocale: (locale: Locale) => void
}

export const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  t: en,
  setLocale: () => {},
})
