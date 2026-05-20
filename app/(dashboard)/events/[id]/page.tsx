import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { EventDetailClient } from '@/components/events/EventDetailClient'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EventDetailPage({ params }: Props) {
  const { id } = await params
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  const { data: event } = await supabase
    .from('events')
    .select(`
      id, name, description, banner_color, is_enabled, created_at, created_by,
      creator:user!events_created_by_fkey(name),
      rounds:rounds(id, name, order_index, is_enabled, scoring_criteria(id, name, max_score, order_index)),
      players:players(count)
    `)
    .eq('id', id)
    .single()

  if (!event) notFound()

  return <EventDetailClient event={event as never} admin={admin} />
}
