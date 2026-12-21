import { useCallback, useEffect } from 'react'
import { useSearchParams } from 'react-router'
import type { Temple } from '../../api/types'
import { bookableDates, todayIst } from '../../lib/format'

function resolveTempleId(temples: Temple[] | undefined, requested: string | null) {
  if (!temples) return undefined
  return temples.find((temple) => temple.id === requested)?.id ?? temples[0]?.id
}

function withSelection(prev: URLSearchParams, templeId: string, date: string) {
  const next = new URLSearchParams(prev)
  next.set('temple', templeId)
  next.set('date', date)
  return next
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
    setParams((prev) => withSelection(prev, templeId, date), { replace: true })
  }, [templeId, date, requestedTemple, requestedDate, setParams])

  const select = useCallback(
    (nextTempleId: string, nextDate: string) => {
      setParams((prev) => withSelection(prev, nextTempleId, nextDate))
    },
    [setParams],
  )

  return { templeId, date, select }
}
