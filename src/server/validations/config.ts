import net from 'node:net'
import { z } from 'zod'
import { serviceSchema, tagSchema } from './service'

const DOMAIN_REGEX = /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/

function isValidAllowlistValue(raw: string): boolean {
  const value = raw.trim()
  if (!value) {
    return false
  }
  if (value.includes('/')) {
    const parts = value.split('/')
    if (parts.length !== 2) {
      return false
    }
    const [ipPart, prefixPart] = parts
    const ipVersion = net.isIP(ipPart)
    if (!ipVersion || !/^\d+$/.test(prefixPart)) {
      return false
    }
    const prefix = Number(prefixPart)
    const maxPrefix = ipVersion === 4 ? 32 : 128
    return prefix >= 0 && prefix <= maxPrefix
  }
  if (net.isIP(value)) {
    return true
  }
  return DOMAIN_REGEX.test(value)
}

export const accessControlEntrySchema = z.object({
  value: z.string().trim().min(1).refine(isValidAllowlistValue, {
    message: 'Must be a valid IPv4/IPv6 address, CIDR range, or domain name',
  }),
  note: z.string().max(120).optional(),
  enabled: z.boolean().optional(),
})

export const accessControlSchema = z.object({
  enabled: z.boolean().optional(),
  trustProxy: z.boolean().optional(),
  action: z.enum(['drop', '403', '404']).optional(),
  recordBlocked: z.boolean().optional(),
  allowlist: z.array(accessControlEntrySchema).optional(),
})

export const backgroundSchema = z.object({
  mode: z.enum(['solid', 'bing', 'custom']).optional(),
  customUrl: z.string().max(2048).optional(),
  blur: z.number().min(0).max(24).optional(),
  overlayOpacity: z.number().min(0).max(85).optional(),
})

export const clockSchema = z.object({
  enabled: z.boolean().optional(),
  showSeconds: z.boolean().optional(),
  showDate: z.boolean().optional(),
  showGreeting: z.boolean().optional(),
})

export const appearanceSchema = z.object({
  background: backgroundSchema.optional(),
  clock: clockSchema.optional(),
  mobileCompact: z.boolean().optional(),
  groupFilterBar: z.boolean().optional(),
})

export const weatherSchema = z.object({
  enabled: z.boolean().optional(),
  locationName: z.string().max(80).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  timezone: z.string().max(64).optional(),
  unit: z.enum(['celsius', 'fahrenheit']).optional(),
})

export const configSchema = z.object({
  title: z.string().optional(),
  lang: z.string().optional(),
  theme: z.string().optional(),
  checkUpdates: z.boolean().optional(),
  tags: z.array(tagSchema).optional(),
  appearance: appearanceSchema.optional(),
  weather: weatherSchema.optional(),
  accessControl: accessControlSchema.optional(),
  services: z.union([
    z.array(serviceSchema),
    z.record(z.array(serviceSchema)),
  ]),
})
