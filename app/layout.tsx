import type { Metadata } from 'next'
import './globals.css'
import { ToastProvider } from '@/components/ui/toast'
import { buildThemeCss, DEFAULT_THEME_COLOR } from '@/lib/theme'
import { ThemeApplier } from '@/components/layout/ThemeApplier'
import { createServiceClient } from '@/lib/supabase/server'

export async function generateMetadata(): Promise<Metadata> {
  try {
    const supabase = createServiceClient()
    const { data } = await supabase.from('site_config').select('site_title, site_description, logo_url').limit(1).single()
    return {
      title: data?.site_title ?? 'BLOCKBOARD — Minecraft Event Scoreboard',
      description: data?.site_description ?? 'Minecraft team event scoreboard admin dashboard',
      ...(data?.logo_url ? { icons: { icon: data.logo_url } } : {}),
    }
  } catch {
    return {
      title: 'BLOCKBOARD — Minecraft Event Scoreboard',
      description: 'Minecraft team event scoreboard admin dashboard',
    }
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const themeCss = buildThemeCss(DEFAULT_THEME_COLOR)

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
        <ThemeApplier color={DEFAULT_THEME_COLOR} />
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}
