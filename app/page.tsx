import { createServiceClient } from '@/lib/supabase/server'
import type { StreamConfig } from '@/types'
import { ScoreboardClient } from './scoreboard/ScoreboardClient'
import { WinnersClient } from './winners/WinnersClient'
import type { WinnerTheme } from './winners/WinnersClient'

export default async function RootPage() {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('site_config')
    .select('scoreboard_theme, scoreboard_mode, scoreboard_start_iso, scoreboard_streams, scoreboard_created_at_ms, winners_confetti, winners_event_id, winners_count')
    .limit(1)
    .single()

  if (data?.winners_confetti && data?.winners_event_id) {
    let winners: { id: string; name: string; total: number }[] = []
    let eventName = ''

    const [leaderboardResult, eventResult] = await Promise.all([
      supabase.rpc('get_event_leaderboard', {
        p_event_id: data.winners_event_id,
        p_limit: 100,
      }),
      supabase.from('events').select('name').eq('id', data.winners_event_id).single(),
    ])

    if (leaderboardResult.data) {
      winners = (
        leaderboardResult.data as {
          player_id: string
          ign: string
          total_score: number
          rank: number
        }[]
      )
        .filter((entry) => entry.total_score > 0)
        .map((entry) => ({
          id: entry.player_id,
          name: entry.ign,
          total: entry.total_score,
        }))
    }

    if (eventResult.data) {
      eventName = eventResult.data.name
    }

    return (
      <WinnersClient
        initialWinners={winners}
        initialTheme={(data.scoreboard_theme ?? 'default') as WinnerTheme}
        initialCount={data.winners_count ?? 10}
        initialConfetti={true}
        eventName={eventName}
      />
    )
  }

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
