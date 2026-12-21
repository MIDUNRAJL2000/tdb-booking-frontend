import { useCallback, useEffect } from 'react'
import { useSearchParams } from 'react-router'
import type { Temple } from '../../api/types'
import { addDays, todayIst } from '../../lib/format'

const BOOKABLE_DAYS = 7

function bookableDates(today: string) {
  return Array.from({ length: BOOKABLE_DAYS }, (_, index) => addDays(today, index))
}

function resolveTempleId(temples: Temple[] | undefined, requested: string | null) {
  if (!temples) return undefined
  return temples.find((temple) => temple.id === requested)?.id ?? temples[0]?.id
}

export function useSelection(temples: Temple[] | undefined) {
  const [params, setParams] = useSearchParams()
  const requestedTemple = params.get('temple')
  const requestedDate = params.get('date')
  const today = todayIst()
  const date = requestedDate && bookableDates(today).includes(requestedDate) ? requestedDate : today
  const templeId = resolveTempleId(temples, requestedTemple)

  useEffect(() => {
    if (!templeId) return
    if (templeId === requestedTemple && date === requestedDate) return
    setParams({ temple: templeId, date }, { replace: true })
  }, [templeId, date, requestedTemple, requestedDate, setParams])

  const select = useCallback(
    (nextTempleId: string, nextDate: string) => {
      setParams({ temple: nextTempleId, date: nextDate })
    },
    [setParams],
  )

  return { templeId, date, select }
}
