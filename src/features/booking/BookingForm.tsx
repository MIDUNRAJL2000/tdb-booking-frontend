import { zodResolver } from '@hookform/resolvers/zod'
import { type FormEvent, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCreateBooking } from '../../api/booking'
import { ApiError, type Booking, type Slot } from '../../api/types'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { useLocale } from '../../i18n/useLocale'
import { formatTime } from '../../lib/format'
import {
  MAX_TICKETS_PER_BOOKING,
  nameSchema,
  phoneSchema,
  ticketsSchema,
} from '../../lib/validation'
import { slotUnavailableReason } from './slotAvailability'

type BookingFormProps = {
  slot: Slot
  onBooked: (booking: Booking) => void
}

const controlClass =
  'min-h-touch w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-text aria-invalid:border-danger'

function bookingSchema(maxTickets: number) {
  return z.object({
    name: nameSchema,
    phone: phoneSchema,
    tickets: ticketsSchema.max(maxTickets),
  })
}

type BookingValues = z.infer<ReturnType<typeof bookingSchema>>

export function BookingForm({ slot, onBooked }: BookingFormProps) {
  const { t, locale } = useLocale()
  const maxTickets = Math.min(slot.remaining, MAX_TICKETS_PER_BOOKING)
  const createBooking = useCreateBooking()
  const unavailable = Boolean(slotUnavailableReason(slot, t.slotStarted, t.slotFull))
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema(maxTickets)),
    defaultValues: { name: '', phone: '', tickets: 1 },
  })

  const idempotencyKey = useRef<string | null>(null)
  const inFlight = useRef(false)

  function book(values: BookingValues) {
    if (inFlight.current) return
    inFlight.current = true
    idempotencyKey.current ??= crypto.randomUUID()
    createBooking.mutate(
      { slotId: slot.id, ...values, idempotencyKey: idempotencyKey.current },
      {
        onSuccess: (booking) => {
          idempotencyKey.current = null
          onBooked(booking)
        },
        onSettled: () => {
          inFlight.current = false
        },
      },
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    void handleSubmit(book)(event)
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      onChange={() => {
        idempotencyKey.current = null
      }}
      className="flex flex-col gap-4"
    >
      <h3 className="text-lg font-semibold">{formatTime(slot.startsAt, locale)}</h3>
      <Field label={t.nameLabel} error={errors.name && t.nameRequired}>
        {(props) => (
          <input {...props} {...register('name')} autoComplete="name" className={controlClass} />
        )}
      </Field>
      <Field label={t.phoneLabel} error={errors.phone && t.phoneInvalid}>
        {(props) => (
          <input
            {...props}
            {...register('phone')}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            className={controlClass}
          />
        )}
      </Field>
      <Field label={t.ticketsLabel} error={errors.tickets && t.ticketsInvalid(maxTickets)}>
        {(props) => (
          <input
            {...props}
            {...register('tickets', { valueAsNumber: true })}
            type="number"
            min={1}
            max={maxTickets}
            step={1}
            className={controlClass}
          />
        )}
      </Field>
      {createBooking.isError && (
        <p role="alert" className="font-medium text-danger">
          {t.bookingError}{' '}
          {createBooking.error instanceof ApiError && t.apiErrors[createBooking.error.code]}
        </p>
      )}
      <output className="sr-only">{createBooking.isPending ? t.booking : ''}</output>
      <Button type="submit" pending={createBooking.isPending} disabled={unavailable}>
        {createBooking.isPending ? t.booking : t.bookButton}
      </Button>
    </form>
  )
}
