import type { ReactNode } from 'react'

type EmptyStateProps = {
  title: string
  message: string
  action?: ReactNode
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-control bg-surface-muted px-4 py-8 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="text-text-muted">{message}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
