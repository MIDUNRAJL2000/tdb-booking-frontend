import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { useLocale } from '../../i18n/useLocale'

export function MyBookingsPage() {
  const { t } = useLocale()
  return (
    <Card title={t.myBookingsTitle}>
      <EmptyState title={t.comingSoonTitle} message={t.comingSoonMessage} />
    </Card>
  )
}
