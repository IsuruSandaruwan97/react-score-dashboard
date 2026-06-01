import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { requireSuperAdmin } from '@/lib/auth/server'
import { EventCreateClient } from '@/components/events/EventCreateClient'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditEventPage({ params }: Props) {
  const { id } = await params
  const admin = await requireSuperAdmin()
  const supabase = createServiceClient()

  const { data: event } = await supabase
    .from('events')
    .select(`
      id, name, description, banner_color, is_enabled,
      rounds_connected, connected_rounds_advance_count,
      rounds:rounds!event_id(id, name, order_index, scoring_criteria(id, name, max_score, order_index)),
      field_defs:player_field_definitions(id, field_name, field_type, is_required, is_primary, show_in_table, is_sort_default, sort_default_direction, order_index),
      judges:event_judges(id, name, order_index)
    `)
    .eq('id', id)
    .single()

  if (!event) notFound()

  return <EventCreateClient admin={admin} mode="edit" eventId={id} initialEvent={event as never} />
}
