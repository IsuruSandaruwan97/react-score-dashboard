import { notFound, redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { EventCreateClient } from '@/components/events/EventCreateClient'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditEventPage({ params }: Props) {
  const { id } = await params
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })
  if (!session?.user) redirect('/login')

  const supabase = createServiceClient()

  const [{ data: admin }, { data: event }] = await Promise.all([
    supabase
      .from('user')
      .select('id, role, name')
      .eq('id', session.user.id)
      .single(),
    supabase
      .from('events')
      .select(`
        id, name, description, banner_color, is_enabled,
        rounds:rounds(id, name, order_index, scoring_criteria(id, name, max_score, order_index)),
        field_defs:player_field_definitions(id, field_name, field_type, is_required, order_index)
      `)
      .eq('id', id)
      .single(),
  ])

  if (!admin || admin.role !== 'super_admin') redirect('/dashboard')
  if (!event) notFound()

  return <EventCreateClient admin={admin} mode="edit" eventId={id} initialEvent={event as never} />
}
