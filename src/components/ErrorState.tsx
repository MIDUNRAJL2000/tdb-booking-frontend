import { useLocale } from '../i18n/useLocale'
import { Button } from './Button'

type ErrorStateProps = {
  message: string
  onRetry: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const { t } = useLocale()
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-control border border-danger bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="font-medium text-danger">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        {t.retry}
      </Button>
    </div>
  )
}
