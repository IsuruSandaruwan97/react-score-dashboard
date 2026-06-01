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

  const [{ data: event }, { data: siteConfig }, { data: fieldDefs }, { data: judges }] = await Promise.all([
    supabase
      .from('events')
      .select(`
        id, name, banner_color, is_enabled,
        rounds_connected, connected_rounds_advance_count,
        rounds:rounds!event_id(id, name, order_index, is_enabled, scoring_criteria(id, name, max_score, order_index))
      `)
      .eq('id', id)
      .single(),
    supabase.from('site_config').select('cursor_tracking_enabled').limit(1).single(),
    supabase.from('player_field_definitions').select('field_name, is_primary, show_in_table, is_sort_default, sort_default_direction').eq('event_id', id).order('order_index'),
    supabase.from('event_judges').select('id, name, order_index').eq('event_id', id).order('order_index'),
  ])

  if (!event) notFound()

  const allFields = (fieldDefs ?? []) as { field_name: string; is_primary: boolean; show_in_table: boolean; is_sort_default: boolean; sort_default_direction: string }[]
  const primaryField = allFields.find(f => f.is_primary)?.field_name ?? null
  const visibleFields = allFields.filter(f => f.show_in_table).map(f => ({ field_name: f.field_name, is_primary: f.is_primary }))
  const sortDefaultField = allFields.find(f => f.is_sort_default)
  const defaultSort = sortDefaultField
    ? { fieldName: sortDefaultField.field_name, direction: (sortDefaultField.sort_default_direction as 'asc' | 'desc') ?? 'asc' }
    : null

  return (
    <ScoreEntryClient
      event={event as never}
      admin={admin}
      cursorTrackingEnabled={siteConfig?.cursor_tracking_enabled ?? false}
      primaryField={primaryField}
      visibleFields={visibleFields}
      defaultSort={defaultSort}
      judges={(judges ?? []) as { id: string; name: string }[]}
    />
  )
}
