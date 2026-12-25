import yaml from 'yaml'
import defu from 'defu'
import type { AccessControlConfig, AppearanceConfig, CompleteConfig, Service, Tag, WeatherConfig } from '~/types'
import { configSchema } from '~/server/validations'

export interface EditableService {
  enabled?: boolean
  type?: string
  title?: string
  description?: string
  link?: string
  target?: '_blank' | '_self' | '_parent' | '_top'
  icon?: {
    url?: string
    name?: string
    wrap?: boolean
    background?: string
    color?: string
  }
  status?: {
    enabled?: boolean
    interval?: number
    animation?: boolean
  }
  tags?: string[]
  options?: Record<string, any>
  secrets?: Record<string, any>
}

export interface EditableGroup {
  title: string
  items: EditableService[]
}

export interface EditableConfig {
  title: string
  lang: NonNullable<CompleteConfig['lang']>
  theme: NonNullable<CompleteConfig['theme']>
  checkUpdates: boolean
  layout: CompleteConfig['layout']
  behaviour: CompleteConfig['behaviour']
  tags: Tag[]
  services: EditableGroup[]
  appearance: AppearanceConfig
  weather: WeatherConfig
  accessControl: AccessControlConfig
}

function normalizeServiceForEdit(item: Record<string, any>): EditableService {
  const rawTags = Array.isArray(item.tags) ? item.tags : []
  const tags = rawTags
    .map((tag: any) => (typeof tag === 'string' ? tag : tag?.name))
    .filter((name: any): name is string => typeof name === 'string' && name.trim().length > 0)

  const normalized: EditableService = {}

  if (item.enabled === false) {
    normalized.enabled = false
  }
  if (item.type) {
    normalized.type = String(item.type)
  }
  if (item.title !== undefined && item.title !== null && String(item.title).length > 0) {
    normalized.title = String(item.title)
  }
  if (item.description !== undefined && item.description !== null && String(item.description).length > 0) {
    normalized.description = String(item.description)
  }
  if (item.link !== undefined && item.link !== null && String(item.link).length > 0) {
    normalized.link = String(item.link)
  }
  if (item.target) {
    normalized.target = item.target
  }
  if (item.icon && typeof item.icon === 'object') {
    const icon: EditableService['icon'] = {}
    if (item.icon.url) {
      icon.url = String(item.icon.url)
    }
    if (item.icon.name) {
      icon.name = String(item.icon.name)
    }
    if (item.icon.wrap !== undefined) {
      icon.wrap = Boolean(item.icon.wrap)
    }
    if (item.icon.background) {
      icon.background = String(item.icon.background)
    }
    if (item.icon.color) {
      icon.color = String(item.icon.color)
    }
    if (Object.keys(icon).length > 0) {
      normalized.icon = icon
    }
  }
  if (item.status && typeof item.status === 'object' && item.status.enabled) {
    normalized.status = {
      enabled: Boolean(item.status.enabled),
      ...(item.status.interval !== undefined ? { interval: Number(item.status.interval) } : {}),
      ...(item.status.animation !== undefined ? { animation: Boolean(item.status.animation) } : {}),
    }
  }
  if (tags.length > 0) {
    normalized.tags = tags
  }
  if (item.options && typeof item.options === 'object' && Object.keys(item.options).length > 0) {
    normalized.options = item.options
  }
  if (item.secrets && typeof item.secrets === 'object' && Object.keys(item.secrets).length > 0) {
    normalized.secrets = item.secrets
  }

  return normalized
}

export async function readEditableConfig(): Promise<{ config: EditableConfig, rawYaml: string, exists: boolean }> {
  const defaults = getDefaultConfig()
  const storage = useStorage('data')

  const exists = await storage.hasItem(configFileName)
  const rawYaml = exists ? ((await storage.getItem<string>(configFileName)) || '') : ''

  const parsed = rawYaml ? (yaml.parse(rawYaml) || {}) : {}
  const groups: EditableGroup[] = []

  if (Array.isArray(parsed.services)) {
    groups.push({
      title: '',
      items: parsed.services.map((item: any) => normalizeServiceForEdit(item || {})),
    })
  } else if (parsed.services && typeof parsed.services === 'object') {
    for (const [title, items] of Object.entries(parsed.services)) {
      groups.push({
        title,
        items: Array.isArray(items)
          ? items.map((item: any) => normalizeServiceForEdit(item || {}))
          : [],
      })
    }
  }

  const merged = defu(
    {
      title: parsed.title,
      lang: parsed.lang,
      theme: parsed.theme,
      checkUpdates: parsed.checkUpdates,
      layout: parsed.layout,
      behaviour: parsed.behaviour,
    },
    {
      title: defaults.title,
      lang: defaults.lang,
      theme: defaults.theme,
      checkUpdates: defaults.checkUpdates,
      layout: defaults.layout,
      behaviour: defaults.behaviour,
    },
  )

  const tags: Tag[] = Array.isArray(parsed.tags)
    ? parsed.tags
      .filter((t: any) => t && typeof t.name === 'string' && typeof t.color === 'string')
      .map((t: any) => ({ name: t.name.trim(), color: t.color }))
    : []

  const accessControl = normalizeAccessControl(parsed.accessControl)
  const rawBg = parsed.appearance?.background || {}
  const rawClock = parsed.appearance?.clock || {}
  const appearance: AppearanceConfig = {
    background: {
      mode: rawBg.mode === 'bing' || rawBg.mode === 'custom' ? rawBg.mode : 'solid',
      customUrl: typeof rawBg.customUrl === 'string' ? rawBg.customUrl.trim() : '',
      blur: typeof rawBg.blur === 'number' && Number.isFinite(rawBg.blur) ? Math.min(24, Math.max(0, rawBg.blur)) : 2,
      overlayOpacity: typeof rawBg.overlayOpacity === 'number' && Number.isFinite(rawBg.overlayOpacity) ? Math.min(85, Math.max(0, rawBg.overlayOpacity)) : 35,
    },
    clock: {
      enabled: Boolean(rawClock.enabled),
      showSeconds: Boolean(rawClock.showSeconds),
      showDate: rawClock.showDate === undefined ? true : Boolean(rawClock.showDate),
      showGreeting: rawClock.showGreeting === undefined ? true : Boolean(rawClock.showGreeting),
    },
    mobileCompact: Boolean(parsed.appearance?.mobileCompact),
    groupFilterBar: Boolean(parsed.appearance?.groupFilterBar),
  }
  const rawWeather = parsed.weather || {}
  const weather: WeatherConfig = {
    enabled: Boolean(rawWeather.enabled),
    locationName: typeof rawWeather.locationName === 'string' ? rawWeather.locationName.trim() : '',
    latitude: typeof rawWeather.latitude === 'number' && Number.isFinite(rawWeather.latitude) ? rawWeather.latitude : null,
    longitude: typeof rawWeather.longitude === 'number' && Number.isFinite(rawWeather.longitude) ? rawWeather.longitude : null,
    timezone: typeof rawWeather.timezone === 'string' && rawWeather.timezone.trim() ? rawWeather.timezone.trim() : 'auto',
    unit: rawWeather.unit === 'fahrenheit' ? 'fahrenheit' : 'celsius',
  }

  return {
    config: {
      ...merged,
      tags,
      services: groups,
      appearance,
      weather,
      accessControl,
    },
    rawYaml,
    exists,
  }
}

export function serializeEditableConfigToYaml(input: EditableConfig): string {
  const cleanTags = (input.tags || [])
    .filter((t) => t.name && t.name.trim().length > 0)
    .map((t) => ({ name: t.name.trim(), color: t.color }))

  const cleanGroups = (input.services || []).map((group) => ({
    title: (group.title || '').trim(),
    items: (group.items || []).map((item) => normalizeServiceForEdit(item)),
  }))

  let servicesPayload: EditableService[] | Record<string, EditableService[]>

  if (cleanGroups.length === 0) {
    servicesPayload = []
  } else if (cleanGroups.length === 1 && !cleanGroups[0].title) {
    servicesPayload = cleanGroups[0].items
  } else {
    const record: Record<string, EditableService[]> = {}
    cleanGroups.forEach((group, idx) => {
      let key = group.title || `Group ${idx + 1}`
      while (Object.prototype.hasOwnProperty.call(record, key)) {
        key = `${key} (${idx + 1})`
      }
      record[key] = group.items
    })
    servicesPayload = record
  }

  const yamlObject: Record<string, any> = {
    title: input.title || 'Mafl Home Page',
    lang: input.lang || 'en',
    theme: input.theme || 'system',
    checkUpdates: input.checkUpdates ?? true,
    layout: {
      grid: {
        small: Number(input.layout?.grid?.small) || 2,
        medium: Number(input.layout?.grid?.medium) || 2,
        large: Number(input.layout?.grid?.large) || 3,
        xlarge: Number(input.layout?.grid?.xlarge) || 4,
      },
    },
    behaviour: {
      target: input.behaviour?.target || '_blank',
    },
  }

  if (cleanTags.length > 0) {
    yamlObject.tags = cleanTags
  }

  const bg = input.appearance?.background
  const bgMode = bg?.mode === 'bing' || bg?.mode === 'custom' ? bg.mode : 'solid'
  const bgCustomUrl = typeof bg?.customUrl === 'string' ? bg.customUrl.trim() : ''
  const bgBlur = typeof bg?.blur === 'number' && Number.isFinite(bg.blur) ? Math.min(24, Math.max(0, Math.round(bg.blur))) : 2
  const bgOverlay = typeof bg?.overlayOpacity === 'number' && Number.isFinite(bg.overlayOpacity) ? Math.min(85, Math.max(0, Math.round(bg.overlayOpacity))) : 35

  const clk = input.appearance?.clock
  const clkEnabled = Boolean(clk?.enabled)
  const clkSeconds = Boolean(clk?.showSeconds)
  const clkDate = clk?.showDate === undefined ? true : Boolean(clk.showDate)
  const clkGreeting = clk?.showGreeting === undefined ? true : Boolean(clk.showGreeting)
  const mobileCompact = Boolean(input.appearance?.mobileCompact)
  const groupFilterBar = Boolean(input.appearance?.groupFilterBar)

  const hasCustomBg = bgMode !== 'solid' || bgCustomUrl.length > 0 || bgBlur !== 2 || bgOverlay !== 35
  const hasCustomClock = clkEnabled || clkSeconds || !clkDate || !clkGreeting

  if (hasCustomBg || hasCustomClock || mobileCompact || groupFilterBar) {
    yamlObject.appearance = {
      ...(hasCustomBg
        ? {
            background: {
              mode: bgMode,
              ...(bgCustomUrl ? { customUrl: bgCustomUrl } : {}),
              blur: bgBlur,
              overlayOpacity: bgOverlay,
            },
          }
        : {}),
      ...(hasCustomClock
        ? {
            clock: {
              enabled: clkEnabled,
              showSeconds: clkSeconds,
              showDate: clkDate,
              showGreeting: clkGreeting,
            },
          }
        : {}),
      ...(mobileCompact ? { mobileCompact: true } : {}),
      ...(groupFilterBar ? { groupFilterBar: true } : {}),
    }
  }

  const w = input.weather
  const wLat = typeof w?.latitude === 'number' && Number.isFinite(w.latitude) ? Number(w.latitude.toFixed(4)) : null
  const wLon = typeof w?.longitude === 'number' && Number.isFinite(w.longitude) ? Number(w.longitude.toFixed(4)) : null
  const wLoc = typeof w?.locationName === 'string' ? w.locationName.trim() : ''
  const wEnabled = Boolean(w?.enabled)
  const wUnit = w?.unit === 'fahrenheit' ? 'fahrenheit' : 'celsius'
  const wTz = typeof w?.timezone === 'string' && w.timezone.trim() ? w.timezone.trim() : 'auto'

  if (wEnabled || wLoc.length > 0 || (wLat !== null && wLon !== null)) {
    yamlObject.weather = {
      enabled: wEnabled,
      ...(wLoc ? { locationName: wLoc } : {}),
      ...(wLat !== null ? { latitude: wLat } : {}),
      ...(wLon !== null ? { longitude: wLon } : {}),
      ...(wTz !== 'auto' ? { timezone: wTz } : {}),
      unit: wUnit,
    }
  }

  const normalizedAc = normalizeAccessControl(input.accessControl)
  const hasCustomAc = normalizedAc.enabled
    || normalizedAc.allowlist.length > 0
    || normalizedAc.trustProxy === false
    || normalizedAc.action !== 'drop'
    || normalizedAc.recordBlocked

  if (hasCustomAc) {
    yamlObject.accessControl = {
      enabled: normalizedAc.enabled,
      trustProxy: normalizedAc.trustProxy,
      action: normalizedAc.action,
      ...(normalizedAc.recordBlocked ? { recordBlocked: true } : {}),
      allowlist: normalizedAc.allowlist,
    }
  }

  yamlObject.services = servicesPayload

  // Validate against Mafl's canonical Zod schema before writing to disk
  configSchema.parse(yamlObject)

  return yaml.stringify(yamlObject, {
    indent: 2,
    lineWidth: 0,
  })
}

export async function writeEditableConfig(input: EditableConfig): Promise<{ rawYaml: string }> {
  const rawYaml = serializeEditableConfigToYaml(input)
  const storage = useStorage('data')

  await storage.setItemRaw(configFileName, rawYaml)

  // Immediately reload in-memory config so subsequent API calls see the update
  await runTask('config:update')

  return { rawYaml }
}

export function isServiceWithLegacyType(service: Partial<Service>): boolean {
  return Boolean(service.type && service.type !== 'base')
}
