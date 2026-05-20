import { requireSuperAdmin } from '@/lib/auth/server'
import { EventCreateClient } from '@/components/events/EventCreateClient'

export default async function CreateEventPage() {
  const admin = await requireSuperAdmin()

  return <EventCreateClient admin={admin} mode="create" />
}
