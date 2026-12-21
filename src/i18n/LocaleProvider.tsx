import { useMemo, useState, type ReactNode } from 'react'
import type { Locale } from '../lib/format'
import { LocaleContext } from './localeContext'
import { en } from './messages'

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('en')
  const value = useMemo(() => ({ locale, t: en, setLocale }), [locale])
  return <LocaleContext value={value}>{children}</LocaleContext>
}
