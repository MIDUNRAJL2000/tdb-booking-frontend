import { useEffect, useRef, useState } from 'react'
import { useSlots, useTemples } from '../../api/booking'
import type { Booking } from '../../api/types'
import { Card } from '../../components/Card'
import { LiveRegion } from '../../components/LiveRegion'
import { ErrorState } from '../../components/ErrorState'
import { Skeleton } from '../../components/Skeleton'
import { useLocale } from '../../i18n/useLocale'
import { todayIst } from '../../lib/format'
import { BookingForm } from './BookingForm'
import { SlotList } from './SlotList'
import { TempleDatePicker } from './TempleDatePicker'

export function BookingPage() {
  const { t } = useLocale()
  const temples = useTemples()
  const [chosenTempleId, setChosenTempleId] = useState<string>()
  const [date, setDate] = useState(() => todayIst())
  const [selectedSlotId, setSelectedSlotId] = useState<string>()
  const [booking, setBooking] = useState<Booking>()
  const templeId = chosenTempleId ?? temples.data?.[0]?.id
  const slots = useSlots(templeId, date)
  const selectedSlot = slots.data?.find((slot) => slot.id === selectedSlotId)
  const successHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (booking) successHeading.current?.focus()
  }, [booking])

  function changeSelection(nextTempleId: string, nextDate: string) {
    setChosenTempleId(nextTempleId)
    setDate(nextDate)
    setSelectedSlotId(undefined)
    setBooking(undefined)
  }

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
            onTempleChange={(next) => changeSelection(next, date)}
            onDateChange={(next) => changeSelection(templeId, next)}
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
      <LiveRegion
        message={booking ? `${t.bookingSuccessTitle}. ${t.bookingSuccessMessage(booking.id)}` : ''}
      />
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
