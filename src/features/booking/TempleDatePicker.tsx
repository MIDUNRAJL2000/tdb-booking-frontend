import type { Temple } from '../../api/types'
import { Field } from '../../components/Field'
import { useLocale } from '../../i18n/useLocale'
import { bookableDates, todayIst } from '../../lib/format'

type TempleDatePickerProps = {
  temples: Temple[]
  templeId: string
  date: string
  onTempleChange: (templeId: string) => void
  onDateChange: (date: string) => void
}

const controlClass =
  'min-h-touch w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-text'

export function TempleDatePicker({
  temples,
  templeId,
  date,
  onTempleChange,
  onDateChange,
}: TempleDatePickerProps) {
  const { t } = useLocale()
  const dates = bookableDates(todayIst())
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.templeLabel}>
        {(props) => (
          <select
            {...props}
            className={controlClass}
            value={templeId}
            onChange={(event) => onTempleChange(event.target.value)}
          >
            {temples.map((temple) => (
              <option key={temple.id} value={temple.id}>
                {temple.name}, {temple.location}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label={t.dateLabel}>
        {(props) => (
          <input
            {...props}
            type="date"
            className={controlClass}
            min={dates[0]}
            max={dates[dates.length - 1]}
            value={date}
            onChange={(event) => event.target.value && onDateChange(event.target.value)}
          />
        )}
      </Field>
    </div>
  )
}
