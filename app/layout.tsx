import type { Metadata } from 'next'
import './globals.css'
import { ToastProvider } from '@/components/ui/toast'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'BLOCKBOARD — Minecraft Event Scoreboard',
  description: 'Minecraft team event scoreboard admin dashboard',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let bgColor = '#1a0a0a'
  try {
    const supabase = await createClient()
    const { data: settings } = await supabase
      .from('settings')
      .select('background_color')
      .limit(1)
      .single()
    if (settings?.background_color) bgColor = settings.background_color
  } catch {
    // settings table may not exist yet during initial setup
  }

  return (
    <html lang="en" style={{ '--bg-base': bgColor } as React.CSSProperties}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}
