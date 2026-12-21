import { useState } from 'react'
import { Link } from 'react-router'
import { useBookings, useCancelBooking } from '../../api/myBookings'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { Skeleton } from '../../components/Skeleton'
import { useLocale } from '../../i18n/useLocale'
import { BookingItem } from './BookingItem'
import { ConfirmCancelDialog } from './ConfirmCancelDialog'

export function BookingList({ phone }: { phone: string }) {
  const { t } = useLocale()
  const bookings = useBookings(phone)
  const cancel = useCancelBooking(phone)
  const [confirmingId, setConfirmingId] = useState<string>()

  if (bookings.isPending) return <Skeleton />
  if (bookings.isError) {
    return <ErrorState message={t.bookingsError} onRetry={() => void bookings.refetch()} />
  }
  if (bookings.data.length === 0) {
    return (
      <EmptyState
        title={t.noBookingsTitle}
        message={t.noBookingsMessage}
        action={
          <Link
            to="/"
            className="inline-flex min-h-touch items-center font-semibold text-primary underline"
          >
            {t.navBook}
          </Link>
        }
      />
    )
  }

  function confirmCancel() {
    if (confirmingId) cancel.mutate(confirmingId)
    setConfirmingId(undefined)
  }

  return (
    <div className="flex flex-col gap-3">
      {cancel.isError && (
        <p role="alert" className="font-medium text-danger">
          {t.cancelError}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {bookings.data.map((booking) => (
          <BookingItem
            key={booking.id}
            booking={booking}
            cancelPending={cancel.isPending && cancel.variables === booking.id}
            onCancel={setConfirmingId}
          />
        ))}
      </ul>
      {confirmingId && (
        <ConfirmCancelDialog onConfirm={confirmCancel} onClose={() => setConfirmingId(undefined)} />
      )}
    </div>
  )
}
