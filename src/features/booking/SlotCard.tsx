import type { Slot } from '../../api/types'
import { useLocale } from '../../i18n/useLocale'
import { formatTime, hasStarted } from '../../lib/format'

type SlotCardProps = {
  slot: Slot
  selected: boolean
  onSelect: (slotId: string) => void
}

export function SlotCard({ slot, selected, onSelect }: SlotCardProps) {
  const { t, locale } = useLocale()
  const unavailableReason = slotUnavailableReason(slot, t.slotStarted, t.slotFull)
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        disabled={Boolean(unavailableReason)}
        onClick={() => onSelect(slot.id)}
        className={`flex min-h-touch w-full items-center justify-between gap-3 rounded-control border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-text-muted ${
          selected
            ? 'border-primary bg-primary text-on-primary'
            : 'border-border-strong bg-surface hover:bg-surface-muted'
        }`}
      >
        <span className="text-lg font-semibold">{formatTime(slot.startsAt, locale)}</span>
        <span className="font-medium">{unavailableReason ?? t.remaining(slot.remaining)}</span>
      </button>
    </li>
  )
}

export function slotUnavailableReason(slot: Slot, startedLabel: string, fullLabel: string) {
  if (hasStarted(slot.startsAt)) return startedLabel
  if (slot.remaining === 0) return fullLabel
  return undefined
}
