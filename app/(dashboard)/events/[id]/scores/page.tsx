import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { ScoreEntryClient } from '@/components/scores/ScoreEntryClient'

interface Props {
  params: Promise<{ id: string }>
}

export default async function ScoreEntryPage({ params }: Props) {
  const { id } = await params
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  const [{ data: event }, { data: siteConfig }] = await Promise.all([
    supabase
      .from('events')
      .select(`
        id, name, banner_color, is_enabled,
        rounds:rounds(id, name, order_index, is_enabled, scoring_criteria(id, name, max_score, order_index))
      `)
      .eq('id', id)
      .single(),
    supabase.from('site_config').select('cursor_tracking_enabled').limit(1).single(),
  ])

  if (!event) notFound()

  return (
    <ScoreEntryClient
      event={event as never}
      admin={admin}
      cursorTrackingEnabled={siteConfig?.cursor_tracking_enabled ?? false}
    />
  )
}
