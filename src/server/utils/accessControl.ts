import net from 'node:net'
import dns from 'node:dns/promises'
import process from 'node:process'
import type { H3Event } from 'h3'
import type { AccessControlConfig, AccessControlEntry } from '~/types/config'
import type { AccessControlBlockedLog, AccessControlResolvedDomain } from '~/types/admin'

const logger = useLogger('access-control')

const DOMAIN_REGEX = /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/
const DDNS_REFRESH_INTERVAL_MS = 5 * 60 * 1000
const DNS_TIMEOUT_MS = 3500
const MAX_BLOCKED_LOG_ENTRIES = 50

const loopbackBlockList = new net.BlockList()
loopbackBlockList.addSubnet('127.0.0.0', 8, 'ipv4')
loopbackBlockList.addAddress('::1', 'ipv6')

const trustedProxyBlockList = new net.BlockList()
trustedProxyBlockList.addSubnet('127.0.0.0', 8, 'ipv4')
trustedProxyBlockList.addSubnet('10.0.0.0', 8, 'ipv4')
trustedProxyBlockList.addSubnet('172.16.0.0', 12, 'ipv4')
trustedProxyBlockList.addSubnet('192.168.0.0', 16, 'ipv4')
trustedProxyBlockList.addSubnet('169.254.0.0', 16, 'ipv4')
trustedProxyBlockList.addAddress('::1', 'ipv6')
trustedProxyBlockList.addSubnet('fc00::', 7, 'ipv6')
trustedProxyBlockList.addSubnet('fe80::', 10, 'ipv6')

export interface ResolvedClientIp {
  clientIp: string | null
  socketIp: string | null
  viaProxy: boolean
  headerSource: string | null
}

interface DomainCacheRecord {
  ips: string[]
  updatedAt: number
  error?: string
}

let activeConfig: AccessControlConfig = getDefaultAccessControl()
let activeBlockList = new net.BlockList()
const domainCache = new Map<string, DomainCacheRecord>()
const blockedLogMap = new Map<string, AccessControlBlockedLog>()
let ddnsTimer: ReturnType<typeof setInterval> | null = null

export function getDefaultAccessControl(): AccessControlConfig {
  return {
    enabled: false,
    trustProxy: true,
    action: 'drop',
    recordBlocked: false,
    allowlist: [],
  }
}

export function normalizeAccessControl(raw?: Partial<AccessControlConfig> | null): AccessControlConfig {
  const defaults = getDefaultAccessControl()
  if (!raw || typeof raw !== 'object') {
    return defaults
  }

  const action = raw.action === '403' || raw.action === '404' || raw.action === 'drop'
    ? raw.action
    : defaults.action

  const allowlist: AccessControlEntry[] = Array.isArray(raw.allowlist)
    ? raw.allowlist
      .filter((item): item is AccessControlEntry => Boolean(item && typeof item.value === 'string' && item.value.trim().length > 0))
      .map((item) => {
        const entry: AccessControlEntry = {
          value: item.value.trim(),
        }
        if (typeof item.note === 'string' && item.note.trim().length > 0) {
          entry.note = item.note.trim()
        }
        if (item.enabled === false) {
          entry.enabled = false
        }
        return entry
      })
    : []

  return {
    enabled: Boolean(raw.enabled),
    trustProxy: raw.trustProxy === undefined ? true : Boolean(raw.trustProxy),
    action,
    recordBlocked: Boolean(raw.recordBlocked),
    allowlist,
  }
}

export function isAccessControlBypassedByEnv(): boolean {
  const val = (process.env.MAFL_ACCESS_CONTROL_BYPASS || '').trim().toLowerCase()
  return val === '1' || val === 'true' || val === 'yes'
}

export function normalizeIp(raw: string | undefined | null): string | null {
  if (!raw) {
    return null
  }
  let value = raw.trim()
  if (!value) {
    return null
  }

  // Strip IPv6 brackets and optional port, e.g. [::1]:12345
  if (value.startsWith('[')) {
    const endIdx = value.indexOf(']')
    if (endIdx !== -1) {
      value = value.slice(1, endIdx)
    }
  } else if (value.includes('.') && value.includes(':') && !value.toLowerCase().startsWith('::ffff:')) {
    // IPv4 with port, e.g. 1.2.3.4:5678
    const lastColon = value.lastIndexOf(':')
    value = value.slice(0, lastColon)
  }

  // Strip IPv6 zone id, e.g. fe80::1%eth0
  const zoneIdx = value.indexOf('%')
  if (zoneIdx !== -1) {
    value = value.slice(0, zoneIdx)
  }

  // Unwrap IPv4-mapped IPv6 addresses ::ffff:1.2.3.4
  if (value.toLowerCase().startsWith('::ffff:')) {
    const mapped = value.slice(7)
    if (net.isIPv4(mapped)) {
      value = mapped
    }
  }

  const version = net.isIP(value)
  return version === 4 || version === 6 ? value : null
}

function ipFamily(ip: string): 'ipv4' | 'ipv6' {
  return net.isIPv4(ip) ? 'ipv4' : 'ipv6'
}

export function isLoopbackIp(ip: string | null): boolean {
  if (!ip) {
    return false
  }
  return loopbackBlockList.check(ip, ipFamily(ip))
}

export function isTrustedProxySocket(ip: string | null): boolean {
  if (!ip) {
    return false
  }
  return trustedProxyBlockList.check(ip, ipFamily(ip))
}

export function classifyAllowlistValue(raw: string): 'ip' | 'cidr' | 'domain' | 'invalid' {
  const value = raw.trim()
  if (!value) {
    return 'invalid'
  }
  if (value.includes('/')) {
    const parts = value.split('/')
    if (parts.length !== 2) {
      return 'invalid'
    }
    const [ipPart, prefixPart] = parts
    const normalized = normalizeIp(ipPart)
    if (!normalized || !/^\d+$/.test(prefixPart)) {
      return 'invalid'
    }
    const prefix = Number(prefixPart)
    const max = net.isIPv4(normalized) ? 32 : 128
    return prefix >= 0 && prefix <= max ? 'cidr' : 'invalid'
  }
  if (normalizeIp(value)) {
    return 'ip'
  }
  if (DOMAIN_REGEX.test(value)) {
    return 'domain'
  }
  return 'invalid'
}

function addEntryToBlockList(blockList: net.BlockList, value: string, resolvedMap: Map<string, DomainCacheRecord>): void {
  const kind = classifyAllowlistValue(value)
  if (kind === 'ip') {
    const ip = normalizeIp(value)
    if (ip) {
      blockList.addAddress(ip, ipFamily(ip))
    }
    return
  }

  if (kind === 'cidr') {
    const [ipPart, prefixPart] = value.trim().split('/')
    const ip = normalizeIp(ipPart)
    const prefix = Number(prefixPart)
    if (ip) {
      blockList.addSubnet(ip, prefix, ipFamily(ip))
    }
    return
  }

  if (kind === 'domain') {
    const key = value.trim().toLowerCase()
    const cached = resolvedMap.get(key)
    if (cached) {
      for (const ip of cached.ips) {
        const normalized = normalizeIp(ip)
        if (normalized) {
          blockList.addAddress(normalized, ipFamily(normalized))
        }
      }
    }
  }
}

function buildBlockList(config: AccessControlConfig, resolvedMap: Map<string, DomainCacheRecord>): net.BlockList {
  const blockList = new net.BlockList()
  for (const entry of config.allowlist) {
    if (entry.enabled === false) {
      continue
    }
    try {
      addEntryToBlockList(blockList, entry.value, resolvedMap)
    } catch (err) {
      logger.warn(`Failed to compile allowlist entry "${entry.value}":`, err)
    }
  }
  return blockList
}

async function resolveDomainIps(domain: string): Promise<{ ips: string[], error?: string }> {
  const withTimeout = <T>(promise: Promise<T>): Promise<T> =>
    Promise.race([
      promise,
      new Promise<T>((_, reject) => setTimeout(() => reject(new Error('DNS lookup timeout')), DNS_TIMEOUT_MS)),
    ])

  const [v4Res, v6Res] = await Promise.allSettled([
    withTimeout(dns.resolve4(domain)),
    withTimeout(dns.resolve6(domain)),
  ])

  const ips = new Set<string>()
  if (v4Res.status === 'fulfilled') {
    for (const ip of v4Res.value) {
      const normalized = normalizeIp(ip)
      if (normalized) {
        ips.add(normalized)
      }
    }
  }
  if (v6Res.status === 'fulfilled') {
    for (const ip of v6Res.value) {
      const normalized = normalizeIp(ip)
      if (normalized) {
        ips.add(normalized)
      }
    }
  }

  if (ips.size === 0) {
    const reason = v4Res.status === 'rejected'
      ? (v4Res.reason instanceof Error ? v4Res.reason.message : String(v4Res.reason))
      : 'No A/AAAA records found'
    return { ips: [], error: reason }
  }

  return { ips: Array.from(ips) }
}

function getEnabledDomains(config: AccessControlConfig): string[] {
  const domains = new Set<string>()
  for (const entry of config.allowlist) {
    if (entry.enabled === false) {
      continue
    }
    if (classifyAllowlistValue(entry.value) === 'domain') {
      domains.add(entry.value.trim().toLowerCase())
    }
  }
  return Array.from(domains)
}

export async function refreshAccessControlDomains(config: AccessControlConfig = activeConfig): Promise<void> {
  const domains = getEnabledDomains(config)
  if (domains.length === 0) {
    return
  }

  await Promise.all(
    domains.map(async (domain) => {
      const previous = domainCache.get(domain)
      const res = await resolveDomainIps(domain)
      if (res.ips.length > 0) {
        domainCache.set(domain, {
          ips: res.ips,
          updatedAt: Date.now(),
        })
      } else if (previous && previous.ips.length > 0) {
        // Keep last known good IPs to prevent temporary DNS outages from locking out the owner
        domainCache.set(domain, {
          ips: previous.ips,
          updatedAt: previous.updatedAt,
          error: res.error || 'DNS refresh failed (keeping previous IPs)',
        })
      } else {
        domainCache.set(domain, {
          ips: [],
          updatedAt: Date.now(),
          error: res.error || 'DNS resolution failed',
        })
      }
    }),
  )

  if (config === activeConfig) {
    activeBlockList = buildBlockList(activeConfig, domainCache)
  }
}

function ensureDdnsTimer(): void {
  const domains = getEnabledDomains(activeConfig)
  if (activeConfig.enabled && domains.length > 0) {
    if (!ddnsTimer) {
      ddnsTimer = setInterval(() => {
        refreshAccessControlDomains(activeConfig).catch((err) => {
          logger.warn('Periodic DDNS refresh error:', err)
        })
      }, DDNS_REFRESH_INTERVAL_MS)
      if (typeof ddnsTimer.unref === 'function') {
        ddnsTimer.unref()
      }
    }
  } else if (ddnsTimer) {
    clearInterval(ddnsTimer)
    ddnsTimer = null
  }
}

export async function syncAccessControl(rawConfig?: Partial<AccessControlConfig> | null, options?: { awaitDns?: boolean }): Promise<void> {
  activeConfig = normalizeAccessControl(rawConfig)
  activeBlockList = buildBlockList(activeConfig, domainCache)
  ensureDdnsTimer()

  const domains = getEnabledDomains(activeConfig)
  if (domains.length > 0) {
    const task = refreshAccessControlDomains(activeConfig).catch((err) => {
      logger.warn('DDNS refresh failed:', err)
    })
    if (options?.awaitDns) {
      await task
    }
  }
}

export function getActiveAccessControl(): AccessControlConfig {
  return activeConfig
}

export function recordBlockedAccess(entry: {
  ip: string | null
  path?: string
  method?: string
  userAgent?: string
  action?: string
}): void {
  if (!activeConfig.recordBlocked || !entry.ip) {
    return
  }

  const now = Date.now()
  const ip = entry.ip
  const path = (entry.path || '/').slice(0, 160)
  const method = (entry.method || 'GET').slice(0, 12).toUpperCase()
  const userAgent = (entry.userAgent || '').slice(0, 120)
  const action = entry.action || activeConfig.action

  const existing = blockedLogMap.get(ip)
  if (existing) {
    existing.hits += 1
    existing.lastPath = path
    existing.method = method
    if (userAgent) {
      existing.userAgent = userAgent
    }
    existing.action = action
    existing.lastSeen = now
    // Refresh insertion order so most recent stays at end
    blockedLogMap.delete(ip)
    blockedLogMap.set(ip, existing)
    return
  }

  if (blockedLogMap.size >= MAX_BLOCKED_LOG_ENTRIES) {
    const oldestKey = blockedLogMap.keys().next().value
    if (oldestKey) {
      blockedLogMap.delete(oldestKey)
    }
  }

  blockedLogMap.set(ip, {
    ip,
    hits: 1,
    lastPath: path,
    method,
    userAgent,
    action,
    firstSeen: now,
    lastSeen: now,
  })
}

export function getBlockedAccessLogs(): AccessControlBlockedLog[] {
  return Array.from(blockedLogMap.values()).sort((a, b) => b.lastSeen - a.lastSeen)
}

export function clearBlockedAccessLogs(): void {
  blockedLogMap.clear()
}

export function getResolvedDomainsList(config: AccessControlConfig = activeConfig): AccessControlResolvedDomain[] {
  const domains = new Set<string>()
  for (const entry of config.allowlist) {
    if (classifyAllowlistValue(entry.value) === 'domain') {
      domains.add(entry.value.trim().toLowerCase())
    }
  }
  return Array.from(domains).map((domain) => {
    const cached = domainCache.get(domain)
    return {
      domain,
      ips: cached?.ips || [],
      updatedAt: cached?.updatedAt || 0,
      ...(cached?.error ? { error: cached.error } : {}),
    }
  })
}

export function resolveClientIpFromHeaders(
  socketRemoteAddress: string | undefined | null,
  getHeader: (name: string) => string | undefined,
  trustProxy: boolean = activeConfig.trustProxy,
): ResolvedClientIp {
  const socketIp = normalizeIp(socketRemoteAddress)

  if (!socketIp) {
    return {
      clientIp: null,
      socketIp: null,
      viaProxy: false,
      headerSource: null,
    }
  }

  if (trustProxy && isTrustedProxySocket(socketIp)) {
    const xRealIp = normalizeIp(getHeader('x-real-ip'))
    if (xRealIp) {
      return {
        clientIp: xRealIp,
        socketIp,
        viaProxy: true,
        headerSource: 'x-real-ip',
      }
    }

    const cfIp = normalizeIp(getHeader('cf-connecting-ip'))
    if (cfIp) {
      return {
        clientIp: cfIp,
        socketIp,
        viaProxy: true,
        headerSource: 'cf-connecting-ip',
      }
    }

    const xff = getHeader('x-forwarded-for')
    if (xff) {
      const firstCandidate = xff.split(',').map((part) => normalizeIp(part)).find(Boolean)
      if (firstCandidate) {
        return {
          clientIp: firstCandidate,
          socketIp,
          viaProxy: true,
          headerSource: 'x-forwarded-for',
        }
      }
    }
  }

  return {
    clientIp: socketIp,
    socketIp,
    viaProxy: false,
    headerSource: null,
  }
}

export function resolveClientIpFromEvent(event: H3Event, trustProxy: boolean = activeConfig.trustProxy): ResolvedClientIp {
  const socketAddr = event.node?.req?.socket?.remoteAddress
  return resolveClientIpFromHeaders(
    socketAddr,
    (name) => getRequestHeader(event, name),
    trustProxy,
  )
}

export function isIpAllowed(clientIp: string | null): boolean {
  if (!activeConfig.enabled || isAccessControlBypassedByEnv()) {
    return true
  }
  if (!clientIp) {
    return true
  }
  if (isLoopbackIp(clientIp)) {
    return true
  }
  return activeBlockList.check(clientIp, ipFamily(clientIp))
}

export async function evaluateCandidateAccessControl(
  candidateRaw: Partial<AccessControlConfig> | null | undefined,
  clientIp: string | null,
): Promise<{ allowed: boolean, config: AccessControlConfig }> {
  const candidate = normalizeAccessControl(candidateRaw)
  if (!candidate.enabled || isAccessControlBypassedByEnv() || !clientIp || isLoopbackIp(clientIp)) {
    return { allowed: true, config: candidate }
  }

  // Clone current cache and resolve any newly added domains before checking
  const tempCache = new Map<string, DomainCacheRecord>(domainCache)
  const domains = getEnabledDomains(candidate)
  await Promise.all(
    domains.map(async (domain) => {
      const existing = tempCache.get(domain)
      if (existing && existing.ips.length > 0 && Date.now() - existing.updatedAt < 60_000) {
        return
      }
      const res = await resolveDomainIps(domain)
      if (res.ips.length > 0) {
        tempCache.set(domain, { ips: res.ips, updatedAt: Date.now() })
      }
    }),
  )

  const blockList = buildBlockList(candidate, tempCache)
  return {
    allowed: blockList.check(clientIp, ipFamily(clientIp)),
    config: candidate,
  }
}
