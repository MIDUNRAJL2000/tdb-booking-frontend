export type Locale = 'en' | 'ml'

export const IST = 'Asia/Kolkata'

const intlLocale: Record<Locale, string> = { en: 'en-IN', ml: 'ml-IN' }

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    timeZone: IST,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(iso))
}

export function formatTime(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    timeZone: IST,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso))
}

export function istDateTimeToIso(dateKey: string, time: string): string {
  return new Date(`${dateKey}T${time}:00+05:30`).toISOString()
}

export function formatDateKey(dateKey: string, locale: Locale): string {
  return formatDate(istDateTimeToIso(dateKey, '12:00'), locale)
}

export function todayIst(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const BOOKABLE_DAYS = 7

export function bookableDates(today: string): string[] {
  return Array.from({ length: BOOKABLE_DAYS }, (_, index) => addDays(today, index))
}

export function hasStarted(startsAt: string, now: Date = new Date()): boolean {
  return new Date(startsAt).getTime() <= now.getTime()
}
