import type { ReactNode } from 'react'

type CardProps = {
  title?: string
  children: ReactNode
}

export function Card({ title, children }: CardProps) {
  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
      {title && <h2 className="mb-4 text-xl font-bold">{title}</h2>}
      {children}
    </section>
  )
}
