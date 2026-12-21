import { useSearchParams } from 'react-router'
import { Card } from '../../components/Card'
import { useLocale } from '../../i18n/useLocale'
import { phoneSchema } from '../../lib/validation'
import { BookingList } from './BookingList'
import { PhoneLookupForm } from './PhoneLookupForm'

export function MyBookingsPage() {
  const { t } = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawPhone = searchParams.get('phone') ?? ''
  const phone = phoneSchema.safeParse(rawPhone).success ? rawPhone.trim() : ''
  return (
    <Card title={t.myBookingsTitle}>
      <div className="flex flex-col gap-5">
        <PhoneLookupForm
          key={rawPhone}
          initialPhone={rawPhone}
          onLookup={(next) => setSearchParams({ phone: next })}
        />
        {phone && <BookingList key={phone} phone={phone} />}
      </div>
    </Card>
  )
}
