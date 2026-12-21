import type { Slot } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { Skeleton } from '../../components/Skeleton'
import { useLocale } from '../../i18n/useLocale'
import { SlotCard } from './SlotCard'

type SlotListProps = {
  slots: Slot[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  selectedSlotId: string | undefined
  onSelect: (slotId: string) => void
}

export function SlotList({
  slots,
  isPending,
  isError,
  onRetry,
  selectedSlotId,
  onSelect,
}: SlotListProps) {
  const { t } = useLocale()
  if (isError) return <ErrorState message={t.slotsError} onRetry={onRetry} />
  if (isPending || !slots) return <Skeleton lines={5} />
  if (slots.length === 0) return <EmptyState title={t.noSlotsTitle} message={t.noSlotsMessage} />
  return (
    <ul aria-label={t.slotsTitle} className="grid gap-3 sm:grid-cols-2">
      {slots.map((slot) => (
        <SlotCard
          key={slot.id}
          slot={slot}
          selected={slot.id === selectedSlotId}
          onSelect={onSelect}
        />
      ))}
    </ul>
  )
}
