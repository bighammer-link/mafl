import crypto from 'node:crypto'
import path from 'node:path'

const ICONS_PREFIX = 'icons'
const MAX_ICON_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+$/

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

export interface LocalIconItem {
  filename: string
  url: string
  size: number
  updatedAt: number
}

function detectExtensionFromBuffer(buffer: Buffer, contentType?: string, filenameHint?: string): string | null {
  if (buffer.length < 4) {
    return null
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8
    && buffer[0] === 0x89
    && buffer[1] === 0x50
    && buffer[2] === 0x4E
    && buffer[3] === 0x47
  ) {
    return '.png'
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return '.jpg'
  }

  // GIF: GIF87a / GIF89a
  if (buffer.subarray(0, 4).toString('ascii') === 'GIF8') {
    return '.gif'
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12
    && buffer.subarray(0, 4).toString('ascii') === 'RIFF'
    && buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp'
  }

  // ICO: 00 00 01 00
  if (buffer[0] === 0x00 && buffer[1] === 0x00 && buffer[2] === 0x01 && buffer[3] === 0x00) {
    return '.ico'
  }

  // SVG: XML or <svg tag (strictly reject HTML error pages)
  const headText = buffer.subarray(0, 1024).toString('utf8').trimStart().toLowerCase()
  if (
    (headText.startsWith('<svg') || (headText.startsWith('<?xml') && headText.includes('<svg')))
    && !headText.includes('<html')
    && !headText.includes('<!doctype html')
  ) {
    return '.svg'
  }

  // Reject any payload that fails magic-byte / SVG verification
  return null
}

function sanitizeSlug(hint?: string): string {
  const raw = (hint || 'icon')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  return raw || 'icon'
}

export function getMimeTypeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase()
  return MIME_BY_EXT[ext] || 'application/octet-stream'
}

export async function saveLocalIconBuffer(
  buffer: Buffer,
  options: { contentType?: string, filenameHint?: string } = {},
): Promise<LocalIconItem> {
  if (!buffer.length) {
    throw new Error('Empty image file')
  }
  if (buffer.length > MAX_ICON_SIZE_BYTES) {
    throw new Error('Image exceeds 5 MB limit')
  }

  const ext = detectExtensionFromBuffer(buffer, options.contentType, options.filenameHint)
  if (!ext) {
    throw new Error('Unsupported image format. Allowed: PNG, JPG, WebP, SVG, GIF, ICO.')
  }

  const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 12)
  const slug = sanitizeSlug(options.filenameHint)
  const filename = `${slug}-${hash}${ext}`
  const storage = useStorage('data')
  const key = `${ICONS_PREFIX}:${filename}`

  await storage.setItemRaw(key, buffer)

  return {
    filename,
    url: `/api/icons/${filename}`,
    size: buffer.length,
    updatedAt: Date.now(),
  }
}

export async function downloadAndSaveRemoteIcon(url: string, hintName?: string): Promise<LocalIconItem> {
  const response = await safeFetch(url, {
    allowHttp: true,
    headers: {
      Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
    },
    timeoutMs: 15000,
    maxRedirects: 3,
  })

  if (!response.ok) {
    throw new Error(`Failed to download image (HTTP ${response.status})`)
  }

  const contentLength = Number(response.headers.get('content-length') || '0')
  if (contentLength > MAX_ICON_SIZE_BYTES) {
    throw new Error('Remote image exceeds 5 MB limit')
  }

  const arrayBuffer = await response.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const contentType = response.headers.get('content-type') || undefined

  let urlFilename = ''
  try {
    urlFilename = path.basename(new URL(url).pathname)
  } catch {
    urlFilename = ''
  }

  return await saveLocalIconBuffer(buffer, {
    contentType,
    filenameHint: hintName || urlFilename || 'logo',
  })
}

export async function listLocalIcons(): Promise<LocalIconItem[]> {
  try {
    const storage = useStorage('data')
    const keys = await storage.getKeys(ICONS_PREFIX)
    const items: LocalIconItem[] = []

    for (const key of keys) {
      const filename = key.replace(/^icons:/, '')
      if (!filename || filename.includes(':') || !SAFE_FILENAME_RE.test(filename)) {
        continue
      }
      const ext = path.extname(filename).toLowerCase()
      if (!(ext in MIME_BY_EXT)) {
        continue
      }
      const meta = await storage.getMeta(key)
      const mtime = meta?.mtime ? new Date(meta.mtime as string | number | Date).getTime() : 0
      items.push({
        filename,
        url: `/api/icons/${filename}`,
        size: Number(meta?.size || 0),
        updatedAt: Number.isNaN(mtime) ? 0 : mtime,
      })
    }

    items.sort((a, b) => b.updatedAt - a.updatedAt)
    return items
  } catch {
    return []
  }
}

export async function readLocalIcon(filename: string): Promise<{ buffer: Buffer, mimeType: string } | null> {
  if (!filename || !SAFE_FILENAME_RE.test(filename) || filename.includes('..')) {
    return null
  }
  const storage = useStorage('data')
  const raw = await storage.getItemRaw(`${ICONS_PREFIX}:${filename}`)
  if (!raw) {
    return null
  }

  const buffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as Uint8Array)
  return {
    buffer,
    mimeType: getMimeTypeForFilename(filename),
  }
}

export async function deleteLocalIcon(filename: string): Promise<boolean> {
  if (!filename || !SAFE_FILENAME_RE.test(filename) || filename.includes('..')) {
    return false
  }
  const storage = useStorage('data')
  const key = `${ICONS_PREFIX}:${filename}`
  if (!await storage.hasItem(key)) {
    return false
  }
  await storage.removeItem(key)
  return true
}
