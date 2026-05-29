import type { Metadata } from 'next'
import { createServiceClient } from '@/lib/supabase/server'
import { WinnersClient } from './WinnersClient'
import type { WinnerTheme } from './WinnersClient'

export const metadata: Metadata = {
  title: 'Winners - Vesak Minecraft Event 2025',
  description: 'Final standings winners announcement for BLOCKBOARD',
}

export default async function WinnersPage() {
  const supabase = createServiceClient()

  const { data: siteConfig } = await supabase
    .from('site_config')
    .select('winners_event_id, winners_count, winners_confetti, scoreboard_theme')
    .limit(1)
    .single()

  let winners: { id: string; name: string; total: number }[] = []
  let eventName = ''

  if (siteConfig?.winners_event_id) {
    const [leaderboardResult, eventResult] = await Promise.all([
      supabase.rpc('get_event_leaderboard', {
        p_event_id: siteConfig.winners_event_id,
        p_limit: 100,
      }),
      supabase.from('events').select('name').eq('id', siteConfig.winners_event_id).single(),
    ])

    if (leaderboardResult.data) {
      winners = (leaderboardResult.data as { player_id: string; ign: string; total_score: number; rank: number }[])
        .filter(entry => entry.total_score > 0)
        .map(entry => ({
          id: entry.player_id,
          name: entry.ign,
          total: entry.total_score,
        }))
    }

    if (eventResult.data) {
      eventName = eventResult.data.name
    }
  }

  return (
    <WinnersClient
      initialWinners={winners}
      initialTheme={(siteConfig?.scoreboard_theme ?? 'default') as WinnerTheme}
      initialCount={siteConfig?.winners_count ?? 10}
      initialConfetti={siteConfig?.winners_confetti ?? true}
      eventName={eventName}
    />
  )
}
