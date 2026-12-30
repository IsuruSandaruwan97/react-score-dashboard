import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'

// Uploads live on disk. In Docker, UPLOAD_DIR must be a mounted volume.
const ROOT = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? './uploads')

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
}
const CONTENT_TYPES = Object.fromEntries(Object.entries(EXTENSIONS).map(([type, ext]) => [ext, type]))

export type Bucket = 'avatars' | 'logos'

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024

/** File extension for an accepted image type, or null if the type is not allowed. */
export function imageExtension(mimeType: string): string | null {
  return EXTENSIONS[mimeType] ?? null
}

/** Save a file and return the URL path it is served from. */
export async function saveUpload(bucket: Bucket, filename: string, data: Buffer): Promise<string> {
  const dir = path.join(ROOT, bucket)
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, filename), data)
  return `/uploads/${bucket}/${filename}`
}

/** Delete every file in the bucket whose name starts with the prefix, except `keep`. */
export async function removeUploads(bucket: Bucket, prefix: string, keep: string): Promise<void> {
  const dir = path.join(ROOT, bucket)
  const files = await readdir(dir).catch(() => [] as string[])
  await Promise.all(files.filter(f => f.startsWith(prefix) && f !== keep).map(f => unlink(path.join(dir, f)).catch(() => {})))
}

export async function readUpload(segments: string[]): Promise<{ data: Buffer; contentType: string } | null> {
  const [bucket, filename] = segments
  if (segments.length !== 2 || !['avatars', 'logos'].includes(bucket)) return null
  if (!/^[A-Za-z0-9_-]+\.[a-z]+$/.test(filename)) return null
  const contentType = CONTENT_TYPES[filename.split('.')[1]]
  if (!contentType) return null
  try {
    return { data: await readFile(path.join(ROOT, bucket, filename)), contentType }
  } catch {
    return null
  }
}
