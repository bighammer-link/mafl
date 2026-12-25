import type { Service } from '~/types/services'

export interface ServicesGroup {
  title?: string
  items: Service[]
}

export interface Tag {
  name: string
  color: 'red' | 'orange' | 'amber' | 'yellow' | 'lime' | 'green' | 'emerald' | 'teal' | 'cyan' | 'sky' | 'blue' | 'indigo' | 'violet' | 'purple' | 'fuchsia' | 'pink' | 'rose'
}

export interface Behaviour {
  target?: '_blank' | '_self' | '_parent' | '_top'
}

export interface Layout {
  grid: {
    small: number
    medium: number
    large: number
    xlarge: number
  }
}

export type AccessControlAction = 'drop' | '403' | '404'

export interface AccessControlEntry {
  value: string
  note?: string
  enabled?: boolean
}

export interface AccessControlConfig {
  enabled: boolean
  trustProxy: boolean
  action: AccessControlAction
  recordBlocked: boolean
  allowlist: AccessControlEntry[]
}

export type BackgroundMode = 'solid' | 'bing' | 'custom'

export interface BackgroundConfig {
  mode: BackgroundMode
  customUrl?: string
  blur: number
  overlayOpacity: number
}

export interface ClockConfig {
  enabled: boolean
  showSeconds: boolean
  showDate: boolean
  showGreeting: boolean
}

export interface AppearanceConfig {
  background: BackgroundConfig
  clock: ClockConfig
  mobileCompact: boolean
  groupFilterBar: boolean
}

export type WeatherUnit = 'celsius' | 'fahrenheit'

export interface WeatherConfig {
  enabled: boolean
  locationName: string
  latitude: number | null
  longitude: number | null
  timezone?: string
  unit: WeatherUnit
}

export interface Config {
  title?: string
  lang?: 'en' | 'ru' | 'zh' | 'hi' | 'es' | 'ar' | 'pl' | 'fr' | 'de' | 'gr' | 'nl'
  theme?: 'system' | 'light' | 'dark' | 'deep' | 'sepia' | 'bluer'
  layout?: Layout
  behaviour?: Behaviour
  tags: Tag[]
  services: ServicesGroup[]
  checkUpdates: boolean
  appearance?: AppearanceConfig
  weather?: WeatherConfig
  accessControl?: AccessControlConfig
}

export type CompleteConfig = Omit<Required<Config>, 'accessControl'> & {
  accessControl?: AccessControlConfig
  adminEnabled?: boolean
  bingMeta?: {
    date: string
    title: string
    copyright: string
  }
  error?: string
}
