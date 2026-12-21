import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createBooking, getSlots, getTemples } from './mockApi'

export function useTemples() {
  return useQuery({ queryKey: ['temples'], queryFn: getTemples })
}

export function useSlots(templeId: string | undefined, date: string) {
  return useQuery({
    queryKey: ['slots', templeId, date],
    queryFn: () => getSlots(templeId ?? '', date),
    enabled: Boolean(templeId),
  })
}

export function useCreateBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBooking,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['slots'] }),
  })
}
