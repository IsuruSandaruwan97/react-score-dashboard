import type { Metadata } from 'next'
import './globals.css'
import { ToastProvider } from '@/components/ui/toast'
import { buildThemeCss, DEFAULT_THEME_COLOR } from '@/lib/theme'
import { ThemeApplier } from '@/components/layout/ThemeApplier'
import { getDb } from '@/lib/db'

// Everything reads live config from the database, so nothing is prerendered at build time.
export const dynamic = 'force-dynamic'

const FALLBACK_FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23ec5751'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='central' text-anchor='middle' font-family='sans-serif' font-weight='800' font-size='18' fill='white'%3EB%3C/text%3E%3C/svg%3E"

export async function generateMetadata(): Promise<Metadata> {
  try {
    const db = getDb()
    const { data } = await db.from('site_config').select('site_title, site_description, logo_url, logo_char').limit(1).single()
    const faviconUrl = data?.logo_url ?? (
      data?.logo_char
        ? `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23ec5751'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='central' text-anchor='middle' font-family='sans-serif' font-weight='800' font-size='18' fill='white'%3E${encodeURIComponent(data.logo_char.slice(0, 1))}%3C/text%3E%3C/svg%3E`
        : FALLBACK_FAVICON
    )
    return {
      title: data?.site_title ?? 'BLOCKBOARD — Event Scoreboard',
      description: data?.site_description ?? 'Event scoreboard and admin dashboard',
      icons: { icon: faviconUrl },
    }
  } catch {
    return {
      title: 'BLOCKBOARD — Event Scoreboard',
      description: 'Event scoreboard and admin dashboard',
      icons: { icon: FALLBACK_FAVICON },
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
