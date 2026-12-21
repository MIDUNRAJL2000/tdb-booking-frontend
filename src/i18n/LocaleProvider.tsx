import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Locale } from '../lib/format'
import { LocaleContext } from './localeContext'
import { en } from './messages'
import { ml } from './ml'

const STORAGE_KEY = 'locale'

function storedLocale(): Locale {
  return localStorage.getItem(STORAGE_KEY) === 'ml' ? 'ml' : 'en'
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(storedLocale)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, locale)
    document.documentElement.lang = locale
  }, [locale])

  const value = useMemo(() => ({ locale, t: locale === 'ml' ? ml : en, setLocale }), [locale])
  return <LocaleContext value={value}>{children}</LocaleContext>
}
