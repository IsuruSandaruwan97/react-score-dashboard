import { requireCurrentAdmin } from '@/lib/auth/server'
import { EventsClient } from '@/components/events/EventsClient'

export default async function EventsPage() {
  const admin = await requireCurrentAdmin()

  return <EventsClient admin={admin} />
}
