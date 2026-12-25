import type { AccessControlConfig, AppearanceConfig, Behaviour, CompleteConfig, Layout, Tag, WeatherConfig } from '~/types/config'
import type { ServiceIcon, ServiceStatus } from '~/types/services'

export interface AdminService {
  enabled?: boolean
  type?: string
  title?: string
  description?: string
  link?: string
  target?: '_blank' | '_self' | '_parent' | '_top'
  icon?: ServiceIcon
  status?: ServiceStatus
  tags?: string[]
  options?: Record<string, any>
  secrets?: Record<string, any>
}

export interface AdminGroup {
  title: string
  items: AdminService[]
}

export interface AdminConfig {
  title: string
  lang: NonNullable<CompleteConfig['lang']>
  theme: NonNullable<CompleteConfig['theme']>
  checkUpdates: boolean
  layout: Layout
  behaviour: Behaviour
  tags: Tag[]
  services: AdminGroup[]
  appearance: AppearanceConfig
  weather: WeatherConfig
  accessControl: AccessControlConfig
}

export interface AccessControlResolvedDomain {
  domain: string
  ips: string[]
  updatedAt: number
  error?: string
}

export interface AccessControlBlockedLog {
  ip: string
  hits: number
  lastPath: string
  method: string
  userAgent: string
  action: string
  firstSeen: number
  lastSeen: number
}

export interface AccessControlStatus {
  clientIp: string
  socketIp: string
  viaProxy: boolean
  headerSource: string | null
  isLoopback: boolean
  envBypassed: boolean
  activeEnabled: boolean
  recordBlocked: boolean
  currentAllowed: boolean
  resolvedDomains: AccessControlResolvedDomain[]
  blockedLogs: AccessControlBlockedLog[]
}

export interface LogoSearchItem {
  thumbnail: string
  image: string
  name?: string
  source: 'selfhst' | 'dashboard-icons' | 'duckduckgo' | 'brave'
  width?: number | null
  height?: number | null
}

export interface LocalIconItem {
  filename: string
  url: string
  size: number
  updatedAt: number
}
