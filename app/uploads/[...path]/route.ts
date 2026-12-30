import { readUpload } from '@/lib/storage'

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const file = await readUpload((await params).path)
  if (!file) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(file.data), {
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      // An uploaded SVG opened directly must not be able to run scripts on this origin.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  })
}
