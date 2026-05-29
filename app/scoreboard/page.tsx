import type { Metadata } from 'next'
import { ScoreboardClient } from './ScoreboardClient'

export const metadata: Metadata = {
  title: 'Scoreboard - Vesak Minecraft Event 2025',
  description: 'Public event scoreboard state for BLOCKBOARD',
}

export default function ScoreboardPage() {
  return <ScoreboardClient />
}
