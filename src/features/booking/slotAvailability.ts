import type { Slot } from '../../api/types'
import { hasStarted } from '../../lib/format'

export function slotUnavailableReason(slot: Slot, startedLabel: string, fullLabel: string) {
  if (hasStarted(slot.startsAt)) return startedLabel
  if (slot.remaining === 0) return fullLabel
  return undefined
}
