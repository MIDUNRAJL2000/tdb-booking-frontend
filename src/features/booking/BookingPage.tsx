import { useEffect, useRef, useState } from 'react'
import { useSlots, useTemples } from '../../api/booking'
import type { Booking } from '../../api/types'
import { Card } from '../../components/Card'
import { ErrorState } from '../../components/ErrorState'
import { Skeleton } from '../../components/Skeleton'
import { useLocale } from '../../i18n/useLocale'
import { BookingForm } from './BookingForm'
import { SlotList } from './SlotList'
import { TempleDatePicker } from './TempleDatePicker'
import { useSelection } from './useSelection'

export function BookingPage() {
  const { t } = useLocale()
  const temples = useTemples()
  const { templeId, date, select } = useSelection(temples.data)
  const selectionKey = `${templeId}|${date}`
  const [shownSelectionKey, setShownSelectionKey] = useState(selectionKey)
  const [selectedSlotId, setSelectedSlotId] = useState<string>()
  const [booking, setBooking] = useState<Booking>()
  const slots = useSlots(templeId, date)
  if (shownSelectionKey !== selectionKey) {
    setShownSelectionKey(selectionKey)
    setSelectedSlotId(undefined)
    setBooking(undefined)
  }
  const selectedSlot = slots.data?.find((slot) => slot.id === selectedSlotId)
  const successHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (booking) successHeading.current?.focus()
  }, [booking])

  function selectSlot(slotId: string) {
    setSelectedSlotId(slotId)
    setBooking(undefined)
  }

  function handleBooked(created: Booking) {
    setBooking(created)
    setSelectedSlotId(undefined)
  }

  return (
    <div className="flex flex-col gap-6">
      <Card title={t.bookTitle}>
        {temples.isError ? (
          <ErrorState message={t.templesError} onRetry={() => temples.refetch()} />
        ) : !temples.data || !templeId ? (
          <Skeleton lines={2} />
        ) : (
          <TempleDatePicker
            temples={temples.data}
            templeId={templeId}
            date={date}
            onTempleChange={(next) => select(next, date)}
            onDateChange={(next) => select(templeId, next)}
          />
        )}
      </Card>
      {booking && (
        <output
          aria-labelledby="booking-success"
          className="block rounded-card border border-success bg-surface p-5 shadow-card"
        >
          <h2
            id="booking-success"
            ref={successHeading}
            tabIndex={-1}
            className="text-xl font-bold text-success"
          >
            {t.bookingSuccessTitle}
          </h2>
          <p>{t.bookingSuccessMessage(booking.id)}</p>
        </output>
      )}
      {templeId && (
        <Card title={t.slotsTitle}>
          <SlotList
            slots={slots.data}
            isPending={slots.isPending}
            isError={slots.isError}
            onRetry={() => slots.refetch()}
            selectedSlotId={selectedSlotId}
            onSelect={selectSlot}
          />
        </Card>
      )}
      {selectedSlot && (
        <Card title={t.bookButton}>
          <BookingForm key={selectedSlot.id} slot={selectedSlot} onBooked={handleBooked} />
        </Card>
      )}
    </div>
  )
}
