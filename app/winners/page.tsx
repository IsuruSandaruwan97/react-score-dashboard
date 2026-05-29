import type { Metadata } from 'next'
import { WinnersClient } from './WinnersClient'

export const metadata: Metadata = {
  title: 'Winners - Vesak Minecraft Event 2025',
  description: 'Final standings winners announcement for BLOCKBOARD',
}

export default function WinnersPage() {
  return <WinnersClient />
}
