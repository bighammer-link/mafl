const logger = useLogger('bing-wallpaper')

const WALLPAPER_PREFIX = 'wallpapers'
const META_KEY = `${WALLPAPER_PREFIX}:bing-meta.json`
const MAX_KEEP_FILES = 7
const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB

export interface BingWallpaperMeta {
  date: string
  filename: string
  title: string
  copyright: string
  fetchedAt: number
}

interface BingApiResponse {
  images?: Array<{
    startdate?: string
    enddate?: string
    url?: string
    title?: string
    copyright?: string
  }>
}

let inFlightFetch: Promise<BingWallpaperMeta> | null = null

export function getShanghaiDateKey(now: Date = new Date()): string {
  // Format YYYY-MM-DD in Asia/Shanghai (UTC+8)
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000
  const cst = new Date(utcMs + 8 * 3600_000)
  const y = cst.getFullYear()
  const m = String(cst.getMonth() + 1).padStart(2, '0')
  const d = String(cst.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function msUntilNextShanghaiMidnight(hour = 0, minute = 15): number {
  const now = new Date()
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000
  const cstNow = new Date(utcMs + 8 * 3600_000)
  const target = new Date(cstNow.getTime())
  target.setHours(hour, minute, 0, 0)
  if (target.getTime() <= cstNow.getTime()) {
    target.setDate(target.getDate() + 1)
  }
  return Math.max(60_000, target.getTime() - cstNow.getTime())
}

export async function getCachedBingMeta(): Promise<BingWallpaperMeta | null> {
  return await readMeta()
}

async function readMeta(): Promise<BingWallpaperMeta | null> {
  try {
    const storage = useStorage('data')
    if (!await storage.hasItem(META_KEY)) {
      return null
    }
    const raw = await storage.getItem<BingWallpaperMeta | string>(META_KEY)
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (parsed && typeof parsed.date === 'string' && typeof parsed.filename === 'string') {
      return parsed
    }
  } catch {
    // ignore corrupted meta
  }
  return null
}

async function cleanupOldWallpapers(keepFilename: string): Promise<void> {
  try {
    const storage = useStorage('data')
    const keys = await storage.getKeys(WALLPAPER_PREFIX)
    const jpgKeys = keys
      .filter((k) => /^wallpapers:bing-\d{4}-\d{2}-\d{2}\.jpg$/.test(k))
      .sort()
    if (jpgKeys.length <= MAX_KEEP_FILES) {
      return
    }
    const toDelete = jpgKeys.slice(0, jpgKeys.length - MAX_KEEP_FILES)
    for (const key of toDelete) {
      if (!key.endsWith(`:${keepFilename}`)) {
        await storage.removeItem(key).catch(() => {})
      }
    }
  } catch {
    // non-fatal
  }
}

async function fetchAndCacheBingWallpaper(dateKey: string): Promise<BingWallpaperMeta> {
  const apiUrl = 'https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN'
  const apiResp = await fetch(apiUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 MaflWallpaper/1.0' },
    signal: AbortSignal.timeout(12_000),
  })
  if (!apiResp.ok) {
    throw new Error(`Bing API HTTP ${apiResp.status}`)
  }

  const data = (await apiResp.json()) as BingApiResponse
  const img = data?.images?.[0]
  if (!img?.url) {
    throw new Error('Bing API returned no image URL')
  }

  const imageUrl = img.url.startsWith('http') ? img.url : `https://www.bing.com${img.url}`
  const imgResp = await fetch(imageUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 MaflWallpaper/1.0' },
    signal: AbortSignal.timeout(20_000),
  })
  if (!imgResp.ok) {
    throw new Error(`Bing image download HTTP ${imgResp.status}`)
  }

  const buf = Buffer.from(await imgResp.arrayBuffer())
  if (buf.length < 1024 || buf.length > MAX_IMAGE_BYTES) {
    throw new Error(`Unexpected Bing wallpaper size: ${buf.length} bytes`)
  }

  const filename = `bing-${dateKey}.jpg`
  const storage = useStorage('data')
  await storage.setItemRaw(`${WALLPAPER_PREFIX}:${filename}`, buf)

  const meta: BingWallpaperMeta = {
    date: dateKey,
    filename,
    title: img.title || '',
    copyright: img.copyright || '',
    fetchedAt: Date.now(),
  }
  await storage.setItem(META_KEY, meta)
  await cleanupOldWallpapers(filename)

  logger.success(`Cached Bing wallpaper for ${dateKey} (${Math.round(buf.length / 1024)} KB)`)
  return meta
}

export async function ensureTodayBingWallpaper(forceRefresh = false): Promise<{ meta: BingWallpaperMeta, buffer: Buffer }> {
  const today = getShanghaiDateKey()
  const storage = useStorage('data')
  const existingMeta = await readMeta()

  if (!forceRefresh && existingMeta && existingMeta.date === today) {
    const fileKey = `${WALLPAPER_PREFIX}:${existingMeta.filename}`
    if (await storage.hasItem(fileKey)) {
      const raw = await storage.getItemRaw(fileKey)
      if (raw) {
        const buffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as Uint8Array)
        return { meta: existingMeta, buffer }
      }
    }
  }

  try {
    if (!inFlightFetch) {
      inFlightFetch = fetchAndCacheBingWallpaper(today).finally(() => {
        inFlightFetch = null
      })
    }
    const meta = await inFlightFetch
    const raw = await storage.getItemRaw(`${WALLPAPER_PREFIX}:${meta.filename}`)
    if (!raw) {
      throw new Error('Cached Bing wallpaper file missing after write')
    }
    const buffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as Uint8Array)
    return { meta, buffer }
  } catch (err) {
    logger.warn('Failed to refresh Bing wallpaper, attempting fallback to cached copy:', err)
    if (existingMeta) {
      const fallbackKey = `${WALLPAPER_PREFIX}:${existingMeta.filename}`
      if (await storage.hasItem(fallbackKey)) {
        const raw = await storage.getItemRaw(fallbackKey)
        if (raw) {
          const buffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as Uint8Array)
          return { meta: existingMeta, buffer }
        }
      }
    }
    throw err
  }
}
