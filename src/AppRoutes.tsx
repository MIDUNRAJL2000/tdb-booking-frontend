import { Route, Routes } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { BookingPage } from './features/booking/BookingPage'
import { LanguageSwitch } from './i18n/LanguageSwitch'
import { MyBookingsPage } from './features/my-bookings/MyBookingsPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout actions={<LanguageSwitch />} />}>
        <Route index element={<BookingPage />} />
        <Route path="my-bookings" element={<MyBookingsPage />} />
      </Route>
    </Routes>
  )
}
