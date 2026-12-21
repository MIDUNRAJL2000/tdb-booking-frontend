import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useLocale } from '../i18n/useLocale'

type AppLayoutProps = {
  actions?: ReactNode
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-touch items-center rounded-control px-3 font-semibold ${
    isActive ? 'bg-surface-muted text-primary' : 'text-text-muted hover:text-text'
  }`

export function AppLayout({ actions }: AppLayoutProps) {
  const { t } = useLocale()
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-lg font-bold text-primary">{t.appTitle}</p>
          <nav aria-label={t.navLabel} className="flex gap-1">
            <NavLink to="/" end className={linkClass}>
              {t.navBook}
            </NavLink>
            <NavLink to="/my-bookings" className={linkClass}>
              {t.navMyBookings}
            </NavLink>
          </nav>
          {actions}
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
