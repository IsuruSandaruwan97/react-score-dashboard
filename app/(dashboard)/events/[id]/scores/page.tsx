import { notFound, redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { ScoreEntryClient } from '@/components/scores/ScoreEntryClient'

interface Props {
  params: Promise<{ id: string }>
}

export default async function ScoreEntryPage({ params }: Props) {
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
        id, name, banner_color, is_enabled,
        rounds:rounds(id, name, order_index, is_enabled, scoring_criteria(id, name, max_score, order_index))
      `)
      .eq('id', id)
      .single(),
  ])

  if (!admin) redirect('/login')
  if (!event) notFound()

  return <ScoreEntryClient event={event as never} admin={admin} />
}
