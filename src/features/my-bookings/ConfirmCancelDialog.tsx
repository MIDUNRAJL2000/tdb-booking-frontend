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

  useEffect(() => {
    keepRef.current?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-text/40 p-4">
      <div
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
