import type { Locale } from '../lib/format'
import { useLocale } from './useLocale'

const options: { value: Locale; label: string; lang: string }[] = [
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'ml', label: 'മലയാളം', lang: 'ml' },
]

export function LanguageSwitch() {
  const { t, locale, setLocale } = useLocale()
  return (
    <fieldset className="m-0 flex gap-1 border-0 p-0">
      <legend className="sr-only">{t.languageLabel}</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          lang={option.lang}
          aria-pressed={locale === option.value}
          onClick={() => setLocale(option.value)}
          className={`min-h-touch min-w-touch rounded-control border px-3 font-semibold ${
            locale === option.value
              ? 'border-primary bg-primary text-on-primary'
              : 'border-border-strong bg-surface text-text hover:bg-surface-muted'
          }`}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
