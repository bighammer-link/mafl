import crypto from 'node:crypto'
import process from 'node:process'
import type { H3Event } from 'h3'

const COOKIE_NAME = 'mafl_admin_session'
const AUTH_STORAGE_KEY = 'admin-auth.json'
const DEFAULT_ADMIN_USERNAME = 'admin'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
const RATE_LIMIT_MAX_ATTEMPTS = 15

const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const SCRYPT_KEYLEN = 64

export const ADMIN_USERNAME_REGEX = /^[a-zA-Z0-9._@-]{2,32}$/

interface RateLimitEntry {
  count: number
  resetAt: number
}

export interface StoredAdminAuth {
  username: string
  passwordHash: string
  sessionVersion: number
  updatedAt: number
}

export interface EffectiveAdminCredentials {
  source: 'file' | 'env'
  username: string
  passwordHash?: string
  plainPassword?: string
  sessionVersion: number
  updatedAt: number
}

const loginAttempts = new Map<string, RateLimitEntry>()

export function getEnvAdminPassword(): string {
  return (process.env.MAFL_ADMIN_PASSWORD || '').trim()
}

export function getEnvAdminUsername(): string {
  const raw = (process.env.MAFL_ADMIN_USERNAME || '').trim()
  return ADMIN_USERNAME_REGEX.test(raw) ? raw : DEFAULT_ADMIN_USERNAME
}

function isResetByEnv(): boolean {
  const val = (process.env.MAFL_ADMIN_RESET || '').trim().toLowerCase()
  return val === '1' || val === 'true' || val === 'yes'
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value).digest()
}

function timingSafeStringEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b))
}

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  })
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString('hex')}`
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false
  }
  const N = Number(parts[1])
  const r = Number(parts[2])
  const p = Number(parts[3])
  const salt = parts[4]
  const expectedHex = parts[5]
  if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p) || !salt || !expectedHex) {
    return false
  }
  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex')
    const derived = crypto.scryptSync(password, salt, expectedBuf.length, { N, r, p })
    return derived.length === expectedBuf.length && crypto.timingSafeEqual(derived, expectedBuf)
  } catch {
    return false
  }
}

async function readStoredAdminAuth(): Promise<StoredAdminAuth | null> {
  if (isResetByEnv()) {
    return null
  }
  try {
    const storage = useStorage('data')
    if (!await storage.hasItem(AUTH_STORAGE_KEY)) {
      return null
    }
    const raw = await storage.getItem<StoredAdminAuth | string>(AUTH_STORAGE_KEY)
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (
      parsed
      && typeof parsed.username === 'string'
      && ADMIN_USERNAME_REGEX.test(parsed.username)
      && typeof parsed.passwordHash === 'string'
      && parsed.passwordHash.startsWith('scrypt$')
    ) {
      return {
        username: parsed.username,
        passwordHash: parsed.passwordHash,
        sessionVersion: typeof parsed.sessionVersion === 'number' ? parsed.sessionVersion : 1,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      }
    }
  } catch {
    // Ignore malformed file and fall back to env
  }
  return null
}

export async function getEffectiveAdminCredentials(): Promise<EffectiveAdminCredentials | null> {
  const stored = await readStoredAdminAuth()
  if (stored) {
    return {
      source: 'file',
      username: stored.username,
      passwordHash: stored.passwordHash,
      sessionVersion: stored.sessionVersion,
      updatedAt: stored.updatedAt,
    }
  }

  const envPassword = getEnvAdminPassword()
  if (!envPassword) {
    return null
  }

  return {
    source: 'env',
    username: getEnvAdminUsername(),
    plainPassword: envPassword,
    sessionVersion: 0,
    updatedAt: 0,
  }
}

export async function isAdminEnabled(): Promise<boolean> {
  return (await getEffectiveAdminCredentials()) !== null
}

function getSigningSecret(creds: EffectiveAdminCredentials): Buffer {
  const salt = process.env.MAFL_ADMIN_SECRET || 'mafl-admin-session-v2'
  const material = creds.source === 'file' ? (creds.passwordHash || '') : (creds.plainPassword || '')
  return crypto
    .createHash('sha256')
    .update(`${salt}:${creds.username}:${creds.sessionVersion}:${material}`)
    .digest()
}

export function verifyPasswordAgainstCredentials(password: string, creds: EffectiveAdminCredentials): boolean {
  if (creds.source === 'file' && creds.passwordHash) {
    return verifyPasswordHash(password, creds.passwordHash)
  }
  if (creds.plainPassword) {
    return timingSafeStringEqual(password, creds.plainPassword)
  }
  return false
}

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const creds = await getEffectiveAdminCredentials()
  if (!creds) {
    return false
  }
  const normalizedUser = username.trim()
  const passwordOk = verifyPasswordAgainstCredentials(password, creds)
  const usernameOk = timingSafeStringEqual(normalizedUser, creds.username)
  return passwordOk && usernameOk
}

export async function updateAdminCredentials(input: {
  currentPassword: string
  newUsername: string
  newPassword?: string
}): Promise<EffectiveAdminCredentials> {
  const current = await getEffectiveAdminCredentials()
  if (!current) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin panel is disabled',
    })
  }

  if (!verifyPasswordAgainstCredentials(input.currentPassword, current)) {
    throw createError({
      statusCode: 401,
      statusMessage: '当前密码不正确',
    })
  }

  const trimmedUsername = input.newUsername.trim()
  if (!ADMIN_USERNAME_REGEX.test(trimmedUsername)) {
    throw createError({
      statusCode: 400,
      statusMessage: '账号需为 2-32 位字母、数字或 . _ - @',
    })
  }

  const nextPassword = input.newPassword ?? ''
  if (nextPassword.length > 0 && (nextPassword.length < 6 || nextPassword.length > 128)) {
    throw createError({
      statusCode: 400,
      statusMessage: '新密码长度需在 6-128 位之间',
    })
  }

  if (trimmedUsername === current.username && nextPassword.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: '账号与密码均未发生变化',
    })
  }

  let nextPasswordHash: string
  if (nextPassword.length > 0) {
    nextPasswordHash = hashAdminPassword(nextPassword)
  } else if (current.source === 'file' && current.passwordHash) {
    nextPasswordHash = current.passwordHash
  } else {
    nextPasswordHash = hashAdminPassword(current.plainPassword || input.currentPassword)
  }

  const record: StoredAdminAuth = {
    username: trimmedUsername,
    passwordHash: nextPasswordHash,
    sessionVersion: (current.sessionVersion || 0) + 1,
    updatedAt: Date.now(),
  }

  const storage = useStorage('data')
  await storage.setItem(AUTH_STORAGE_KEY, record)

  return {
    source: 'file',
    username: record.username,
    passwordHash: record.passwordHash,
    sessionVersion: record.sessionVersion,
    updatedAt: record.updatedAt,
  }
}

function createSessionToken(creds: EffectiveAdminCredentials): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: creds.username,
      ver: creds.sessionVersion,
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomBytes(12).toString('hex'),
    }),
  ).toString('base64url')

  const sig = crypto
    .createHmac('sha256', getSigningSecret(creds))
    .update(payload)
    .digest('base64url')

  return `${payload}.${sig}`
}

function verifySessionToken(token: string | undefined, creds: EffectiveAdminCredentials | null): boolean {
  if (!token || !creds) {
    return false
  }

  const parts = token.split('.')
  if (parts.length !== 2) {
    return false
  }

  const [payload, sig] = parts
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret(creds))
    .update(payload)
    .digest('base64url')

  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string
      ver?: number
      exp?: number
    }
    return (
      typeof parsed.exp === 'number'
      && parsed.exp > Date.now()
      && parsed.sub === creds.username
      && parsed.ver === creds.sessionVersion
    )
  } catch {
    return false
  }
}

export async function isAdminAuthenticated(event: H3Event): Promise<boolean> {
  const creds = await getEffectiveAdminCredentials()
  const token = getCookie(event, COOKIE_NAME)
  return verifySessionToken(token, creds)
}

export async function setAdminSessionCookie(event: H3Event, credsOverride?: EffectiveAdminCredentials): Promise<void> {
  const creds = credsOverride || (await getEffectiveAdminCredentials())
  if (!creds) {
    return
  }

  const token = createSessionToken(creds)
  const forwardedProto = getRequestHeader(event, 'x-forwarded-proto')
  const isHttps = forwardedProto === 'https' || getRequestURL(event).protocol === 'https:'

  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  })
}

export function clearAdminSessionCookie(event: H3Event): void {
  deleteCookie(event, COOKIE_NAME, {
    path: '/',
  })
}

export async function requireAdminAuth(event: H3Event): Promise<void> {
  const creds = await getEffectiveAdminCredentials()
  if (!creds) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin panel is disabled. Set MAFL_ADMIN_PASSWORD environment variable.',
    })
  }

  const token = getCookie(event, COOKIE_NAME)
  if (!verifySessionToken(token, creds)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
    })
  }
}

function getRateLimitKey(event: H3Event): string {
  const resolved = resolveClientIpFromEvent(event)
  return resolved.clientIp || getRequestIP(event, { xForwardedFor: true }) || 'unknown'
}

export function checkLoginRateLimit(event: H3Event): void {
  const ip = getRateLimitKey(event)
  const now = Date.now()
  const entry = loginAttempts.get(ip)

  if (entry && entry.resetAt > now && entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    throw createError({
      statusCode: 429,
      statusMessage: '尝试次数过多，请 10 分钟后再试。',
    })
  }
}

export function recordLoginFailure(event: H3Event): void {
  const ip = getRateLimitKey(event)
  const now = Date.now()
  const entry = loginAttempts.get(ip)

  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
  } else {
    entry.count += 1
  }
}

export function clearLoginFailures(event: H3Event): void {
  const ip = getRateLimitKey(event)
  loginAttempts.delete(ip)
}
