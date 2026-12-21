import { Button } from '../../components/Button'
import type { Booking } from '../../api/types'
import { useLocale } from '../../i18n/useLocale'
import { formatDate, formatTime, hasStarted } from '../../lib/format'

type BookingItemProps = {
  booking: Booking
  cancelPending: boolean
  onCancel: (bookingId: string) => void
}

export function BookingItem({ booking, cancelPending, onCancel }: BookingItemProps) {
  const { t, locale } = useLocale()
  const cancelled = booking.status === 'cancelled'
  const started = hasStarted(booking.startsAt)
  return (
    <li className="flex flex-col gap-3 rounded-control border border-border p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold">{booking.templeName}</h3>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${cancelled ? 'bg-surface-muted text-text-muted' : 'bg-surface-muted text-success'}`}
        >
          {cancelled ? t.statusCancelled : t.statusConfirmed}
        </span>
      </div>
      <p className="text-text-muted">
        {formatDate(booking.startsAt, locale)} · {formatTime(booking.startsAt, locale)} ·{' '}
        {t.ticketsCount(booking.tickets)} · {booking.id}
      </p>
      {!cancelled && started && <p className="text-sm text-text-muted">{t.cancelStartedReason}</p>}
      {!cancelled && !started && (
        <Button
          variant="secondary"
          className="self-start"
          pending={cancelPending}
          onClick={() => onCancel(booking.id)}
        >
          {t.cancelButton}
        </Button>
      )}
    </li>
  )
}
