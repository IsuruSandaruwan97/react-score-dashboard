import type { Metadata } from 'next'
import './globals.css'
import { ToastProvider } from '@/components/ui/toast'
import { createServiceClient } from '@/lib/supabase/server'
import { buildThemeCss, DEFAULT_THEME_COLOR } from '@/lib/theme'
import { ThemeApplier } from '@/components/layout/ThemeApplier'

export const metadata: Metadata = {
  title: 'BLOCKBOARD — Minecraft Event Scoreboard',
  description: 'Minecraft team event scoreboard admin dashboard',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let shellColor = DEFAULT_THEME_COLOR
  try {
    const supabase = createServiceClient()
    const { data: settings } = await supabase
      .from('settings')
      .select('background_color')
      .limit(1)
      .single()
    if (settings?.background_color) shellColor = settings.background_color
  } catch {
    // settings table may not exist yet during initial setup
  }

  const themeCss = buildThemeCss(shellColor)

  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeApplier color={shellColor} />
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}
