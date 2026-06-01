import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { requireCurrentAdmin } from '@/lib/auth/server'
import { EventDetailClient } from '@/components/events/EventDetailClient'

interface Props {
  params: Promise<{ id: string }>
}

interface FieldDef {
  id: string
  field_name: string
  field_type: string
  is_required: boolean
  is_primary: boolean
  show_in_table: boolean
  order_index: number
}

export default async function EventDetailPage({ params }: Props) {
  const { id } = await params
  const admin = await requireCurrentAdmin()
  const supabase = createServiceClient()

  // Round 1: fetch event, field defs, and scoring criteria in parallel
  const [{ data: event }, { data: fieldsData }, { data: criteriaData }] = await Promise.all([
    supabase
      .from('events')
      .select(`
        id, name, description, banner_color, is_enabled, created_at, created_by,
        external_api_enabled, external_api_ign_field, external_api_round_id, external_api_criterion_id,
        creator:user!events_created_by_fkey(name),
        rounds:rounds!event_id(id, name, order_index, is_enabled, scoring_criteria(id, name, max_score, order_index)),
        players:players(count)
      `)
      .eq('id', id)
      .single(),
    supabase
      .from('player_field_definitions')
      .select('id, field_name, field_type, is_required, is_primary, show_in_table, order_index')
      .eq('event_id', id)
      .order('order_index', { ascending: true }),
    supabase
      .from('scoring_criteria')
      .select('id, rounds!inner(event_id)')
      .eq('rounds.event_id', id),
  ])

  if (!event) notFound()

  // Round 2: fetch scores using criteria IDs (depends on round 1)
  let initialStats: { highestScore: number; avgScore: number } | null = null
  if (criteriaData && criteriaData.length > 0) {
    const criterionIds = (criteriaData as { id: string }[]).map(c => c.id)
    const { data: scoresData } = await supabase
      .from('scores')
      .select('player_id, score')
      .in('criterion_id', criterionIds)
      .not('score', 'is', null)

    if (scoresData && scoresData.length > 0) {
      const totalsMap: Record<string, number> = {}
      for (const { player_id, score } of scoresData as { player_id: string; score: number }[]) {
        totalsMap[player_id] = (totalsMap[player_id] ?? 0) + score
      }
      const totals = Object.values(totalsMap)
      if (totals.length > 0) {
        initialStats = {
          highestScore: Math.max(...totals),
          avgScore: Math.round(totals.reduce((a, b) => a + b, 0) / totals.length),
        }
      }
    }
  }

  return (
    <EventDetailClient
      event={event as never}
      admin={admin}
      initialFieldDefs={(fieldsData ?? []) as FieldDef[]}
      initialStats={initialStats}
    />
  )
}
