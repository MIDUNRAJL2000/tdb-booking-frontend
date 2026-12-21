import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { useLocale } from '../../i18n/useLocale'

export function BookingPage() {
  const { t } = useLocale()
  return (
    <Card title={t.bookTitle}>
      <EmptyState title={t.comingSoonTitle} message={t.comingSoonMessage} />
    </Card>
  )
}
