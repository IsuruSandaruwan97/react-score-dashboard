import type { Metadata } from 'next'
import { createServiceClient } from '@/lib/supabase/server'
import type { StreamConfig } from '@/types'
import { ScoreboardClient } from './ScoreboardClient'

export const metadata: Metadata = {
  title: 'Scoreboard - Vesak Minecraft Event 2025',
  description: 'Public event scoreboard state for BLOCKBOARD',
}

export default async function ScoreboardPage() {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('site_config')
    .select('scoreboard_theme, scoreboard_mode, scoreboard_start_iso, scoreboard_streams, scoreboard_created_at_ms')
    .limit(1)
    .single()

  return (
    <ScoreboardClient
      initialTheme={data?.scoreboard_theme ?? 'default'}
      initialMode={data?.scoreboard_mode ?? 'auto'}
      initialStartISO={data?.scoreboard_start_iso ?? ''}
      initialStreams={(data?.scoreboard_streams ?? []) as StreamConfig[]}
      initialCreatedAtMs={data?.scoreboard_created_at_ms ?? 0}
    />
  )
}
