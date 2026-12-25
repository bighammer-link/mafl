import type { WeatherConfig } from '~/types/config'

export interface WeatherSearchResult {
  id: number
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
  timezone?: string
}

export interface WeatherPayload {
  enabled: true
  locationName: string
  temperature: number
  apparentTemperature: number
  humidity: number
  windSpeed: number
  tempMax: number | null
  tempMin: number | null
  weatherCode: number
  conditionText: string
  icon: string
  isDay: boolean
  unitSymbol: '°C' | '°F'
  windUnit: string
  updatedAt: number
}

const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000 // 15 minutes
const weatherCache = new Map<string, { data: WeatherPayload, expiresAt: number }>()

function describeWmoCode(code: number, isDay: boolean, isZh: boolean): { text: string, icon: string } {
  const t = (en: string, zh: string) => (isZh ? zh : en)
  if (code === 0) {
    return { text: isDay ? t('Clear', '晴') : t('Clear night', '晴夜'), icon: isDay ? 'mdi:weather-sunny' : 'mdi:weather-night' }
  }
  if (code === 1) {
    return { text: t('Mainly clear', '大部晴朗'), icon: isDay ? 'mdi:weather-partly-cloudy' : 'mdi:weather-night-partly-cloudy' }
  }
  if (code === 2) {
    return { text: t('Partly cloudy', '多云'), icon: isDay ? 'mdi:weather-partly-cloudy' : 'mdi:weather-night-partly-cloudy' }
  }
  if (code === 3) {
    return { text: t('Overcast', '阴'), icon: 'mdi:weather-cloudy' }
  }
  if (code === 45 || code === 48) {
    return { text: t('Fog', '雾'), icon: 'mdi:weather-fog' }
  }
  if (code === 51 || code === 53 || code === 55) {
    return { text: t('Drizzle', '毛毛雨'), icon: 'mdi:weather-rainy' }
  }
  if (code === 56 || code === 57) {
    return { text: t('Freezing drizzle', '冻毛毛雨'), icon: 'mdi:weather-snowy-rainy' }
  }
  if (code === 61) {
    return { text: t('Light rain', '小雨'), icon: 'mdi:weather-rainy' }
  }
  if (code === 63) {
    return { text: t('Moderate rain', '中雨'), icon: 'mdi:weather-pouring' }
  }
  if (code === 65) {
    return { text: t('Heavy rain', '大雨'), icon: 'mdi:weather-pouring' }
  }
  if (code === 66 || code === 67) {
    return { text: t('Freezing rain', '冻雨'), icon: 'mdi:weather-snowy-rainy' }
  }
  if (code === 71 || code === 73 || code === 75 || code === 77) {
    return { text: code === 75 ? t('Heavy snow', '大雪') : t('Snow', '降雪'), icon: 'mdi:weather-snowy' }
  }
  if (code === 80 || code === 81 || code === 82) {
    return { text: t('Rain showers', '阵雨'), icon: 'mdi:weather-pouring' }
  }
  if (code === 85 || code === 86) {
    return { text: t('Snow showers', '阵雪'), icon: 'mdi:weather-snowy-heavy' }
  }
  if (code === 95 || code === 96 || code === 99) {
    return { text: t('Thunderstorm', '雷阵雨'), icon: 'mdi:weather-lightning-rainy' }
  }
  return { text: t('Unknown', '未知'), icon: 'mdi:weather-cloudy' }
}

export async function searchWeatherLocations(query: string, lang = 'en'): Promise<WeatherSearchResult[]> {
  const q = query.trim()
  if (!q) {
    return []
  }

  const apiLang = lang === 'zh' ? 'zh' : 'en'
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=${apiLang}&format=json`
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 MaflWeather/1.0' },
    signal: AbortSignal.timeout(8000),
  })
  if (!resp.ok) {
    throw new Error(`Open-Meteo geocoding HTTP ${resp.status}`)
  }

  const json = (await resp.json()) as { results?: Array<Record<string, any>> }
  return (json.results || []).map((item) => ({
    id: Number(item.id),
    name: String(item.name || ''),
    admin1: item.admin1 ? String(item.admin1) : undefined,
    country: item.country ? String(item.country) : undefined,
    latitude: Number(Number(item.latitude).toFixed(4)),
    longitude: Number(Number(item.longitude).toFixed(4)),
    timezone: item.timezone ? String(item.timezone) : 'auto',
  }))
}

export async function fetchCurrentWeather(cfg: WeatherConfig, lang = 'en'): Promise<WeatherPayload | null> {
  if (!cfg.enabled || cfg.latitude === null || cfg.longitude === null) {
    return null
  }

  const isZh = lang === 'zh'
  const unit = cfg.unit === 'fahrenheit' ? 'fahrenheit' : 'celsius'
  const tz = cfg.timezone || 'auto'
  const cacheKey = `${cfg.latitude},${cfg.longitude},${unit},${tz},${cfg.locationName},${isZh ? 'zh' : 'en'}`
  const now = Date.now()
  const cached = weatherCache.get(cacheKey)
  if (cached && cached.expiresAt > now) {
    return cached.data
  }

  const params = new URLSearchParams({
    latitude: String(cfg.latitude),
    longitude: String(cfg.longitude),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    daily: 'temperature_2m_max,temperature_2m_min',
    temperature_unit: unit,
    timezone: tz,
    forecast_days: '1',
  })

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 MaflWeather/1.0' },
    signal: AbortSignal.timeout(8000),
  })
  if (!resp.ok) {
    if (cached) {
      return cached.data
    }
    throw new Error(`Open-Meteo forecast HTTP ${resp.status}`)
  }

  const json = (await resp.json()) as Record<string, any>
  const current = json.current || {}
  const daily = json.daily || {}
  const isDay = Number(current.is_day) === 1
  const code = Number(current.weather_code ?? -1)
  const desc = describeWmoCode(code, isDay, isZh)

  const payload: WeatherPayload = {
    enabled: true,
    locationName: cfg.locationName || `${cfg.latitude.toFixed(2)}, ${cfg.longitude.toFixed(2)}`,
    temperature: Math.round(Number(current.temperature_2m ?? 0) * 10) / 10,
    apparentTemperature: Math.round(Number(current.apparent_temperature ?? 0) * 10) / 10,
    humidity: Math.round(Number(current.relative_humidity_2m ?? 0)),
    windSpeed: Math.round(Number(current.wind_speed_10m ?? 0) * 10) / 10,
    tempMax: Array.isArray(daily.temperature_2m_max) && daily.temperature_2m_max.length > 0
      ? Math.round(Number(daily.temperature_2m_max[0]) * 10) / 10
      : null,
    tempMin: Array.isArray(daily.temperature_2m_min) && daily.temperature_2m_min.length > 0
      ? Math.round(Number(daily.temperature_2m_min[0]) * 10) / 10
      : null,
    weatherCode: code,
    conditionText: desc.text,
    icon: desc.icon,
    isDay,
    unitSymbol: unit === 'fahrenheit' ? '°F' : '°C',
    windUnit: json.current_units?.wind_speed_10m || 'km/h',
    updatedAt: now,
  }

  weatherCache.set(cacheKey, {
    data: payload,
    expiresAt: now + WEATHER_CACHE_TTL_MS,
  })

  return payload
}
