import { useLocale } from '../i18n/useLocale'

type SkeletonProps = {
  lines?: number
}

export function Skeleton({ lines = 3 }: SkeletonProps) {
  const { t } = useLocale()
  return (
    <output className="flex flex-col gap-3">
      <span className="sr-only">{t.loading}</span>
      {Array.from({ length: lines }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="h-14 animate-pulse rounded-control bg-surface-muted"
        />
      ))}
    </output>
  )
}
