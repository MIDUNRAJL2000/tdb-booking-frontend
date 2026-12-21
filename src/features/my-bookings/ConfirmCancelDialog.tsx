import { useEffect, useId, useRef } from 'react'
import { Button } from '../../components/Button'
import { useLocale } from '../../i18n/useLocale'

type ConfirmCancelDialogProps = {
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmCancelDialog({ onConfirm, onClose }: ConfirmCancelDialogProps) {
  const { t } = useLocale()
  const titleId = useId()
  const messageId = useId()
  const keepRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    keepRef.current?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      const panel = panelRef.current
      if (event.key !== 'Tab' || !panel) return
      const buttons = panel.querySelectorAll<HTMLElement>('button:not([disabled])')
      const first = buttons[0]
      const last = buttons[buttons.length - 1]
      if (!first || !last) return
      const active = document.activeElement
      const inside = panel.contains(active)
      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      if (trigger?.isConnected) trigger.focus()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-text/40 p-4">
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="w-full max-w-sm rounded-card bg-surface p-5 shadow-card"
      >
        <h3 id={titleId} className="text-lg font-bold">
          {t.cancelConfirmTitle}
        </h3>
        <p id={messageId} className="mt-2 text-text-muted">
          {t.cancelConfirmMessage}
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button ref={keepRef} variant="secondary" onClick={onClose}>
            {t.cancelKeep}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {t.cancelConfirm}
          </Button>
        </div>
      </div>
    </div>
  )
}
