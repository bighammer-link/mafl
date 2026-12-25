import crypto from 'node:crypto'
import dns from 'node:dns/promises'
import fs from 'node:fs/promises'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'

export interface LogoSearchResult {
  thumbnail: string
  image: string
  name?: string
  source: 'selfhst' | 'dashboard-icons' | 'duckduckgo' | 'brave'
  width?: number | null
  height?: number | null
}

const ICON_INDEX_CACHE_TTL_MS = 24 * 60 * 60 * 1000
const WEB_SEARCH_CACHE_TTL_MS = 60 * 60 * 1000
const ICON_SEARCH_MAX_RESULTS = 36

const DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

export function isPrivateOrReservedIp(ip: string): boolean {
  const version = net.isIP(ip)
  if (version === 4) {
    const parts = ip.split('.').map(Number)
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true
    }
    const [a, b] = parts
    if (a === 0 || a === 10 || a === 127) {
      return true
    }
    if (a === 100 && b >= 64 && b <= 127) {
      return true // CGNAT 100.64.0.0/10
    }
    if (a === 169 && b === 254) {
      return true // Link-local
    }
    if (a === 172 && b >= 16 && b <= 31) {
      return true
    }
    if (a === 192 && b === 168) {
      return true
    }
    if (a === 198 && (b === 18 || b === 19)) {
      return true // Benchmarking
    }
    if (a >= 224) {
      return true // Multicast & reserved
    }
    return false
  }

  if (version === 6) {
    const normalized = ip.toLowerCase()
    if (normalized === '::' || normalized === '::1') {
      return true
    }
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7)
      if (net.isIP(mapped) === 4) {
        return isPrivateOrReservedIp(mapped)
      }
    }
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return true // ULA fc00::/7
    }
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true // Link-local fe80::/10
    }
    if (normalized.startsWith('ff')) {
      return true // Multicast
    }
    return false
  }

  return true
}

async function assertSafeHostname(hostname: string): Promise<void> {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Blocked private or local hostname')
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Blocked private or reserved IP address')
    }
    return
  }

  const records = await dns.lookup(host, { all: true })
  if (!records.length) {
    throw new Error('Failed to resolve host')
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Blocked private or reserved IP address')
    }
  }
}

export interface SafeFetchOptions {
  allowedHosts?: string[]
  allowHttp?: boolean
  headers?: Record<string, string>
  timeoutMs?: number
  maxRedirects?: number
}

export async function safeFetch(rawUrl: string, options: SafeFetchOptions = {}): Promise<Response> {
  const {
    allowedHosts,
    allowHttp = false,
    headers = {},
    timeoutMs = 15000,
    maxRedirects = 3,
  } = options

  let currentUrl = rawUrl

  for (let hop = 0; hop <= maxRedirects; hop++) {
    let parsed: URL
    try {
      parsed = new URL(currentUrl)
    } catch {
      throw new Error('Invalid URL')
    }

    const validProtocol = allowHttp
      ? (parsed.protocol === 'https:' || parsed.protocol === 'http:')
      : parsed.protocol === 'https:'
    if (!validProtocol) {
      throw new Error(`Disallowed protocol: ${parsed.protocol}`)
    }

    const host = parsed.hostname.toLowerCase()
    if (allowedHosts && !allowedHosts.includes(host)) {
      throw new Error(`Host not in allowlist: ${host}`)
    }

    await assertSafeHostname(host)

    const response = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': DEFAULT_UA,
        ...headers,
      },
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      if (!location) {
        return response
      }
      currentUrl = new URL(location, parsed).toString()
      continue
    }

    return response
  }

  throw new Error('Too many redirects')
}

async function readCacheFile<T>(cacheKey: string, ttlMs: number): Promise<{ data: T, stale: boolean } | null> {
  const filePath = path.join(os.tmpdir(), `${cacheKey}.json`)
  try {
    const stat = await fs.stat(filePath)
    const content = await fs.readFile(filePath, 'utf8')
    const data = JSON.parse(content) as T
    const stale = (Date.now() - stat.mtimeMs) > ttlMs
    return { data, stale }
  } catch {
    return null
  }
}

async function writeCacheFile(cacheKey: string, data: unknown): Promise<void> {
  const filePath = path.join(os.tmpdir(), `${cacheKey}.json`)
  try {
    await fs.writeFile(filePath, JSON.stringify(data), 'utf8')
  } catch {
    // Non-fatal cache write failure
  }
}

async function fetchCachedIndex<T>(name: string, url: string): Promise<T | null> {
  const cacheKey = `mafl-icon-index-${name}`
  const cached = await readCacheFile<T>(cacheKey, ICON_INDEX_CACHE_TTL_MS)
  if (cached && !cached.stale) {
    return cached.data
  }

  try {
    const response = await safeFetch(url, {
      allowedHosts: ['cdn.jsdelivr.net'],
      headers: { Accept: 'application/json' },
      timeoutMs: 15000,
    })
    if (response.ok) {
      const data = await response.json() as T
      await writeCacheFile(cacheKey, data)
      return data
    }
  } catch {
    // Fall back to stale cache if available
  }

  return cached ? cached.data : null
}

function scoreIconMatch(query: string, name: string, slug: string): number {
  const q = query.toLowerCase()
  const n = name.toLowerCase()
  const s = slug.toLowerCase()

  if (s === q || n === q) {
    return 100
  }
  if (s.startsWith(q) || n.startsWith(q)) {
    return 75
  }
  if (s.includes(q) || n.includes(q)) {
    return 50
  }
  return 0
}

interface SelfhstIconEntry {
  Name?: string
  Reference?: string
  PNG?: string
  SVG?: string
}

async function searchSelfhstIcons(query: string): Promise<Array<LogoSearchResult & { score: number }>> {
  const index = await fetchCachedIndex<SelfhstIconEntry[]>(
    'selfhst',
    'https://cdn.jsdelivr.net/gh/selfhst/icons/index.json',
  )
  if (!Array.isArray(index)) {
    return []
  }

  const results: Array<LogoSearchResult & { score: number }> = []
  for (const icon of index) {
    const name = icon.Name || ''
    const slug = icon.Reference || ''
    if (!slug) {
      continue
    }
    const score = scoreIconMatch(query, name, slug)
    if (score === 0) {
      continue
    }

    let url = ''
    if (icon.PNG === 'Yes') {
      url = `https://cdn.jsdelivr.net/gh/selfhst/icons/png/${slug}.png`
    } else if (icon.SVG === 'Yes') {
      url = `https://cdn.jsdelivr.net/gh/selfhst/icons/svg/${slug}.svg`
    } else {
      continue
    }

    results.push({
      name: name || slug,
      source: 'selfhst',
      thumbnail: url,
      image: url,
      width: null,
      height: null,
      score,
    })
  }

  return results
}

interface DashboardIconsTree {
  png?: string[]
  svg?: string[]
}

async function searchDashboardIcons(query: string): Promise<Array<LogoSearchResult & { score: number }>> {
  const tree = await fetchCachedIndex<DashboardIconsTree>(
    'dashboard-icons',
    'https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/tree.json',
  )
  if (!tree || !Array.isArray(tree.png)) {
    return []
  }

  const results: Array<LogoSearchResult & { score: number }> = []
  for (const file of tree.png) {
    const slug = file.replace(/\.png$/i, '')
    if (/-(light|dark)$/i.test(slug)) {
      continue
    }
    const score = scoreIconMatch(query, slug, slug)
    if (score === 0) {
      continue
    }

    const url = `https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/${file}`
    results.push({
      name: slug,
      source: 'dashboard-icons',
      thumbnail: url,
      image: url,
      width: null,
      height: null,
      score,
    })
  }

  return results
}

export async function searchCuratedIcons(query: string): Promise<LogoSearchResult[]> {
  const term = query.trim()
  if (!term) {
    return []
  }

  const [selfhst, dashboard] = await Promise.all([
    searchSelfhstIcons(term),
    searchDashboardIcons(term),
  ])

  const merged = [...selfhst, ...dashboard]
  merged.sort((a, b) => b.score - a.score || (a.name || '').localeCompare(b.name || ''))

  const seen = new Set<string>()
  const deduped: LogoSearchResult[] = []
  for (const item of merged) {
    const key = `${item.source}:${(item.name || '').toLowerCase()}`
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    const { score: _score, ...rest } = item
    deduped.push(rest)
    if (deduped.length >= ICON_SEARCH_MAX_RESULTS) {
      break
    }
  }

  return deduped
}

async function getDdgVqdToken(query: string): Promise<string | null> {
  const url = `https://duckduckgo.com/?q=${encodeURIComponent(query)}&ia=images`
  try {
    const response = await safeFetch(url, {
      allowedHosts: ['duckduckgo.com'],
      timeoutMs: 12000,
    })
    if (!response.ok) {
      return null
    }
    const html = await response.text()
    const match = html.match(/vqd="?([\d-]+)"?/)
    return match ? match[1] : null
  } catch {
    return null
  }
}

async function fetchDdgImages(query: string, vqd: string): Promise<LogoSearchResult[] | null> {
  const params = new URLSearchParams({
    l: 'us-en',
    o: 'json',
    q: query,
    vqd,
    f: ',,transparent,Wide,',
    p: '1',
  })

  try {
    const response = await safeFetch(`https://duckduckgo.com/i.js?${params.toString()}`, {
      allowedHosts: ['duckduckgo.com'],
      headers: {
        Accept: 'application/json',
        Referer: 'https://duckduckgo.com/',
      },
      timeoutMs: 12000,
    })
    if (!response.ok) {
      return null
    }

    const data = await response.json() as { results?: Array<Record<string, any>> }
    if (!Array.isArray(data.results) || data.results.length === 0) {
      return null
    }

    const pngResults: LogoSearchResult[] = []
    const otherResults: LogoSearchResult[] = []

    for (const row of data.results) {
      const image = typeof row.image === 'string' ? row.image : ''
      const thumbnail = typeof row.thumbnail === 'string' ? row.thumbnail : image
      if (!image) {
        continue
      }

      const item: LogoSearchResult = {
        thumbnail,
        image,
        name: typeof row.title === 'string' ? row.title : undefined,
        source: 'duckduckgo',
        width: typeof row.width === 'number' ? row.width : null,
        height: typeof row.height === 'number' ? row.height : null,
      }

      let isPng = false
      try {
        isPng = new URL(image).pathname.toLowerCase().endsWith('.png')
      } catch {
        isPng = false
      }

      if (isPng) {
        pngResults.push(item)
      } else {
        otherResults.push(item)
      }
    }

    const combined = [...pngResults, ...otherResults].slice(0, 30)
    return combined.length > 0 ? combined : null
  } catch {
    return null
  }
}

async function searchDdgLogos(baseQuery: string): Promise<LogoSearchResult[] | null> {
  const pngQuery = `${baseQuery} filetype:png`
  const vqdPng = await getDdgVqdToken(pngQuery)
  if (vqdPng) {
    const res = await fetchDdgImages(pngQuery, vqdPng)
    if (res && res.length > 0) {
      return res
    }
  }

  const vqd = await getDdgVqdToken(baseQuery)
  if (!vqd) {
    return null
  }
  return await fetchDdgImages(baseQuery, vqd)
}

async function searchBraveLogos(baseQuery: string): Promise<LogoSearchResult[] | null> {
  const url = `https://search.brave.com/images?q=${encodeURIComponent(baseQuery)}`
  try {
    const response = await safeFetch(url, {
      allowedHosts: ['search.brave.com'],
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Referer': 'https://search.brave.com/',
      },
      timeoutMs: 12000,
    })
    if (!response.ok) {
      return null
    }
    const html = await response.text()
    const matches = html.match(/https:\/\/imgs\.search\.brave\.com\/[A-Za-z0-9_-]+\/rs:fit:[0-9:]+\/[^"'\\\s]+/g)
    if (!matches || matches.length === 0) {
      return null
    }

    const unique = Array.from(new Set(matches))
    const results: LogoSearchResult[] = []

    for (const src of unique) {
      const fit = src.match(/\/rs:fit:(\d+):(\d+)/)
      if (fit) {
        const largestSide = Math.max(Number(fit[1]), Number(fit[2]))
        if (largestSide > 0 && largestSide <= 64) {
          continue
        }
      }
      results.push({
        thumbnail: src,
        image: src,
        source: 'brave',
        width: null,
        height: null,
      })
      if (results.length >= 30) {
        break
      }
    }

    return results.length > 0 ? results : null
  } catch {
    return null
  }
}

export async function searchWebLogos(
  query: string,
  source: 'all' | 'duckduckgo' | 'brave' = 'all',
): Promise<{ results: LogoSearchResult[], error?: string }> {
  const trimmed = query.trim()
  if (!trimmed) {
    return { results: [] }
  }

  const searchTerm = `${trimmed} logo`
  const hash = crypto.createHash('md5').update(`${source}|${searchTerm.toLowerCase()}`).digest('hex')
  const cacheKey = `mafl-logo-web-v1-${hash}`

  const cached = await readCacheFile<LogoSearchResult[]>(cacheKey, WEB_SEARCH_CACHE_TTL_MS)
  if (cached && !cached.stale && cached.data.length > 0) {
    return { results: cached.data }
  }

  let results: LogoSearchResult[] | null = null

  if (source === 'duckduckgo' || source === 'all') {
    results = await searchDdgLogos(searchTerm)
  }

  if ((!results || results.length === 0) && (source === 'brave' || source === 'all')) {
    results = await searchBraveLogos(searchTerm)
  }

  if (results && results.length > 0) {
    await writeCacheFile(cacheKey, results)
    return { results }
  }

  if (source === 'brave') {
    return { results: [], error: 'Brave 未返回结果或触发限流，请稍后再试或切换 DuckDuckGo / 图标库。' }
  }
  if (source === 'duckduckgo') {
    return { results: [], error: 'DuckDuckGo 未返回结果或触发限流，请尝试 Brave 或图标库。' }
  }
  return { results: [], error: 'DuckDuckGo 和 Brave 均未返回结果，请检查服务器外网连通性或改用图标库 / 本地上传。' }
}

export async function searchIconifyIcons(query: string): Promise<string[]> {
  const trimmed = query.trim()
  if (!trimmed) {
    return []
  }

  const url = `https://api.iconify.design/search?query=${encodeURIComponent(trimmed)}&limit=36`
  const response = await safeFetch(url, {
    allowedHosts: ['api.iconify.design'],
    headers: { Accept: 'application/json' },
    timeoutMs: 12000,
  })
  if (!response.ok) {
    return []
  }

  const data = await response.json() as { icons?: string[] }
  return Array.isArray(data.icons) ? data.icons : []
}
