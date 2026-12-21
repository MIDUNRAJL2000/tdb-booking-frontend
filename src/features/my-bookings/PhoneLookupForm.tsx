import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { useLocale } from '../../i18n/useLocale'
import { phoneSchema } from '../../lib/validation'

type PhoneLookupFormProps = {
  initialPhone: string
  onLookup: (phone: string) => void
}

export function PhoneLookupForm({ initialPhone, onLookup }: PhoneLookupFormProps) {
  const { t } = useLocale()
  const [phone, setPhone] = useState(initialPhone)
  const [error, setError] = useState<string>()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = phoneSchema.safeParse(phone)
    if (!result.success) {
      setError(t.phoneInvalid)
      return
    }
    setError(undefined)
    onLookup(result.data)
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <Field label={t.phoneLabel} error={error}>
          {(props) => (
            <input
              {...props}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="min-h-touch rounded-control border border-border-strong bg-surface px-3"
            />
          )}
        </Field>
      </div>
      <Button type="submit">{t.lookupButton}</Button>
    </form>
  )
}
