import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelBooking, getBookings } from './mockApi'
import type { Booking } from './types'

const bookingsKey = (phone: string) => ['bookings', phone] as const

export function useBookings(phone: string) {
  return useQuery({
    queryKey: bookingsKey(phone),
    queryFn: () => getBookings(phone),
    enabled: phone !== '',
  })
}

export function useCancelBooking(phone: string) {
  const queryClient = useQueryClient()
  const key = bookingsKey(phone)
  return useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onMutate: async (bookingId) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Booking[]>(key)
      queryClient.setQueryData<Booking[]>(key, (bookings) =>
        bookings?.map((booking) =>
          booking.id === bookingId ? { ...booking, status: 'cancelled' } : booking,
        ),
      )
      return { previous }
    },
    onError: (_error, _bookingId, context) => {
      queryClient.setQueryData(key, context?.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['slots'] }),
  })
}
