<template>
  <div class="space-y-5">
    <!-- Wallpaper Settings Card -->
    <div class="p-5 rounded-2xl border border-fg/10 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-semibold">
            {{ t('Homepage Wallpaper', '首页背景壁纸') }}
          </h2>
          <p class="text-xs text-fg-dimmed mt-0.5">
            {{ t('Choose a solid background, Bing Daily Wallpaper (auto-cached locally every day at 00:15 UTC+8), or a custom image URL.', '支持纯色背景、Bing 每日壁纸（服务端每天凌晨 00:15 自动拉取本地缓存）或自定义图片直链。') }}
          </p>
        </div>
        <button
          v-if="appearance.background.mode === 'bing'"
          type="button"
          :disabled="refreshingBing"
          class="px-3 py-1.5 rounded-xl border border-fg/15 hover:bg-fg/5 text-xs text-fg-dimmed hover:text-fg flex items-center gap-1.5 disabled:opacity-40"
          @click="refreshBingWallpaper"
        >
          <Icon name="mdi:refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': refreshingBing }" />
          <span>{{ refreshingBing ? t('Refreshing...', '拉取中...') : t('Refresh Today\'s Bing Wallpaper', '立即刷新今日壁纸') }}</span>
        </button>
      </div>

      <!-- Mode Selector -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          v-for="opt in bgModeOptions"
          :key="opt.value"
          type="button"
          class="p-3 rounded-xl border text-left transition-all"
          :class="appearance.background.mode === opt.value
            ? 'border-brand-500 bg-brand-500/10'
            : 'border-fg/10 hover:border-fg/25 bg-fg/[0.01]'"
          @click="setBgMode(opt.value)"
        >
          <div class="text-sm font-medium flex items-center justify-between">
            <span class="flex items-center gap-1.5">
              <Icon :name="opt.icon" class="w-4 h-4" />
              <span>{{ opt.label }}</span>
            </span>
            <Icon
              v-if="appearance.background.mode === opt.value"
              name="mdi:check-circle"
              class="w-4 h-4 text-brand-600"
            />
          </div>
          <p class="text-[11px] text-fg-dimmed mt-1">
            {{ opt.desc }}
          </p>
        </button>
      </div>

      <!-- Custom Wallpaper URL -->
      <div v-if="appearance.background.mode === 'custom'" class="space-y-1.5">
        <label class="block text-xs text-fg-dimmed">{{ t('Custom Wallpaper Image URL', '自定义壁纸图片 URL') }}</label>
        <input
          v-model="appearance.background.customUrl"
          type="url"
          placeholder="https://example.com/wallpaper.jpg"
          class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm font-mono"
          @input="emit('dirty')"
        >
      </div>

      <!-- Wallpaper Live Preview & Sliders -->
      <template v-if="appearance.background.mode !== 'solid'">
        <div class="relative h-44 rounded-2xl overflow-hidden border border-fg/10 bg-fg/5">
          <img
            v-if="previewImageUrl"
            :src="previewImageUrl"
            alt=""
            class="w-full h-full object-cover"
            :style="previewBlurStyle"
          >
          <div
            v-else
            class="w-full h-full flex items-center justify-center text-xs text-fg-dimmed"
          >
            {{ t('Enter an image URL to preview', '请输入壁纸图片 URL 查看效果') }}
          </div>
          <div
            class="absolute inset-0"
            :style="{ backgroundColor: `rgba(0, 0, 0, ${appearance.background.overlayOpacity / 100})` }"
          />
          <!-- Sample Glass Card Overlay -->
          <div class="absolute inset-0 flex flex-col justify-between p-4">
            <div class="text-xs font-semibold text-white/95 drop-shadow">
              {{ t('Live Wallpaper Preview', '常用服务预览') }}
            </div>
            <div class="w-56 px-3 py-2.5 rounded-xl bg-white/75 dark:bg-neutral-900/65 backdrop-blur-md border border-white/40 dark:border-white/15 flex items-center gap-2.5 shadow">
              <div class="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center text-brand-600 flex-shrink-0">
                <Icon name="mdi:compass-outline" class="w-5 h-5" />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-semibold truncate">
                  {{ t('Glass Card Sample', '毛玻璃卡片示例') }}
                </div>
                <div class="text-[10px] text-fg-dimmed truncate">
                  {{ t('Auto-adaptive readability', '自动适配壁纸可读性') }}
                </div>
              </div>
            </div>
            <div v-if="appearance.background.mode === 'bing' && bingMeta" class="text-[11px] text-white/85 truncate drop-shadow">
              {{ bingMeta.date }} · {{ bingMeta.copyright || bingMeta.title }}
            </div>
          </div>
        </div>

        <div v-if="bingError" class="text-xs text-red-500">
          {{ bingError }}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-fg-dimmed">{{ t('Background Blur', '背景模糊度') }}</span>
              <span class="font-mono font-medium">{{ appearance.background.blur }} px</span>
            </div>
            <input
              v-model.number="appearance.background.blur"
              type="range"
              min="0"
              max="24"
              step="1"
              class="w-full accent-brand-600"
              @input="emit('dirty')"
            >
          </div>
          <div>
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-fg-dimmed">{{ t('Dark Overlay Opacity', '暗色遮罩强度') }}</span>
              <span class="font-mono font-medium">{{ appearance.background.overlayOpacity }}%</span>
            </div>
            <input
              v-model.number="appearance.background.overlayOpacity"
              type="range"
              min="0"
              max="85"
              step="5"
              class="w-full accent-brand-600"
              @input="emit('dirty')"
            >
          </div>
        </div>
      </template>
    </div>

    <!-- Weather Widget Settings Card -->
    <div class="p-5 rounded-2xl border border-fg/10 space-y-4">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-semibold flex items-center gap-2">
            <span>{{ t('Bottom-Right Weather Widget (Open-Meteo)', '右下角实时天气 (Open-Meteo)') }}</span>
            <span
              class="text-xs px-2 py-0.5 rounded-full font-medium"
              :class="weather.enabled
                ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                : 'bg-fg/10 text-fg-dimmed'"
            >
              {{ weather.enabled ? t('Enabled', '已开启') : t('Disabled', '未开启') }}
            </span>
          </h2>
          <p class="text-xs text-fg-dimmed mt-0.5">
            {{ t('Powered by free API-keyless Open-Meteo, cached 15 minutes server-side, loaded asynchronously without blocking first paint.', '基于 Open-Meteo 免费开放接口，服务端缓存 15 分钟，首页右下角异步加载，不阻塞首屏。') }}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          :aria-checked="weather.enabled"
          class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none"
          :class="weather.enabled ? 'bg-brand-600' : 'bg-fg/20'"
          @click="toggleWeather"
        >
          <span
            class="inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform"
            :class="weather.enabled ? 'translate-x-6' : 'translate-x-1'"
          />
        </button>
      </div>

      <!-- City Search -->
      <div class="space-y-2 pt-1">
        <label class="block text-xs text-fg-dimmed">{{ t('Search City (auto-fills coordinates)', '搜索城市（自动填充经纬度）') }}</label>
        <div class="flex gap-2">
          <div class="relative flex-1">
            <Icon name="mdi:map-search-outline" class="w-4 h-4 text-fg-dimmed absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="cityQuery"
              type="text"
              :placeholder="t('Enter city name, e.g. Tokyo, London, Shanghai...', '输入中文或英文城市名，如 上海、北京、Tokyo...')"
              class="w-full pl-9 pr-3 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              @keyup.enter.prevent="searchCity"
            >
          </div>
          <button
            type="button"
            :disabled="searchingCity || !cityQuery.trim()"
            class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-40 flex items-center gap-1.5"
            @click="searchCity"
          >
            <Icon v-if="searchingCity" name="mdi:loading" class="w-4 h-4 animate-spin" />
            <span>{{ t('Search', '搜索') }}</span>
          </button>
        </div>

        <p v-if="citySearchError" class="text-xs text-red-500">
          {{ citySearchError }}
        </p>

        <div v-if="cityResults.length > 0" class="rounded-xl border border-fg/10 divide-y divide-fg/10 overflow-hidden bg-fg/[0.02]">
          <button
            v-for="loc in cityResults"
            :key="loc.id"
            type="button"
            class="w-full px-3.5 py-2.5 text-left hover:bg-brand-500/10 flex items-center justify-between gap-2 transition-colors"
            @click="selectCity(loc)"
          >
            <div class="min-w-0">
              <div class="text-sm font-medium truncate">
                {{ loc.name }}
                <span class="text-xs font-normal text-fg-dimmed">
                  {{ [loc.admin1, loc.country].filter(Boolean).join(' · ') }}
                </span>
              </div>
              <div class="text-[11px] font-mono text-fg-dimmed">
                {{ loc.latitude }}, {{ loc.longitude }} ({{ loc.timezone || 'auto' }})
              </div>
            </div>
            <span class="text-xs text-brand-600 dark:text-brand-400 flex-shrink-0">{{ t('Select', '选择') }}</span>
          </button>
        </div>
      </div>

      <!-- Location Details -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
        <div>
          <label class="block text-xs text-fg-dimmed mb-1">{{ t('Display Name', '显示地名') }}</label>
          <input
            v-model="weather.locationName"
            type="text"
            maxlength="80"
            :placeholder="t('e.g. Tokyo', '例如 上海')"
            class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
            @input="emit('dirty')"
          >
        </div>
        <div>
          <label class="block text-xs text-fg-dimmed mb-1">{{ t('Temperature Unit', '温度单位') }}</label>
          <select
            v-model="weather.unit"
            class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
            @change="emit('dirty')"
          >
            <option value="celsius">
              {{ t('Celsius (°C)', '摄氏度 (°C)') }}
            </option>
            <option value="fahrenheit">
              {{ t('Fahrenheit (°F)', '华氏度 (°F)') }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-xs text-fg-dimmed mb-1">{{ t('Latitude', '纬度 (Latitude)') }}</label>
          <input
            :value="weather.latitude ?? ''"
            type="number"
            step="0.0001"
            min="-90"
            max="90"
            placeholder="35.6895"
            class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm font-mono"
            @input="onCoordInput('latitude', ($event.target as HTMLInputElement).value)"
          >
        </div>
        <div>
          <label class="block text-xs text-fg-dimmed mb-1">{{ t('Longitude', '经度 (Longitude)') }}</label>
          <input
            :value="weather.longitude ?? ''"
            type="number"
            step="0.0001"
            min="-180"
            max="180"
            placeholder="139.6917"
            class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm font-mono"
            @input="onCoordInput('longitude', ($event.target as HTMLInputElement).value)"
          >
        </div>
      </div>

      <p
        v-if="weather.enabled && !hasValidCoords"
        class="text-xs text-amber-600 dark:text-amber-400"
      >
        {{ t('Weather widget is enabled — please search for a city or enter valid coordinates before saving.', '提示：已开启天气挂件，请先通过上方搜索框选择一个城市（或手动填写有效经纬度）再保存。') }}
      </p>
    </div>

    <!-- Top Clock & Layout Options Card -->
    <div class="p-5 rounded-2xl border border-fg/10 space-y-5">
      <!-- Minimalist Top Clock -->
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-semibold flex items-center gap-2">
              <span>{{ t('Minimalist Top Clock & Date', '首页顶部极简时钟与日期') }}</span>
              <span
                class="text-xs px-2 py-0.5 rounded-full font-medium"
                :class="appearance.clock.enabled
                  ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                  : 'bg-fg/10 text-fg-dimmed'"
              >
                {{ appearance.clock.enabled ? t('Enabled', '已开启') : t('Disabled', '未开启') }}
              </span>
            </h2>
            <p class="text-xs text-fg-dimmed mt-0.5">
              {{ t('Clean centered clock, localized date, and time-of-day greeting at the top of the homepage (pure client-side, zero latency).', '在首页顶部居中显示清爽的时间、日期与问候语（纯客户端渲染，零网络开销，搭配壁纸效果极佳）。') }}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            :aria-checked="appearance.clock.enabled"
            class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none"
            :class="appearance.clock.enabled ? 'bg-brand-600' : 'bg-fg/20'"
            @click="toggleClock"
          >
            <span
              class="inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform"
              :class="appearance.clock.enabled ? 'translate-x-6' : 'translate-x-1'"
            />
          </button>
        </div>

        <div v-if="appearance.clock.enabled" class="flex flex-wrap gap-4 pt-1 pl-0.5">
          <label class="inline-flex items-center gap-2 text-xs text-fg-dimmed cursor-pointer select-none">
            <input
              v-model="appearance.clock.showDate"
              type="checkbox"
              class="rounded accent-brand-600"
              @change="emit('dirty')"
            >
            <span>{{ t('Show date & weekday', '显示日期与星期') }}</span>
          </label>
          <label class="inline-flex items-center gap-2 text-xs text-fg-dimmed cursor-pointer select-none">
            <input
              v-model="appearance.clock.showGreeting"
              type="checkbox"
              class="rounded accent-brand-600"
              @change="emit('dirty')"
            >
            <span>{{ t('Show greeting', '显示时段问候语') }}</span>
          </label>
          <label class="inline-flex items-center gap-2 text-xs text-fg-dimmed cursor-pointer select-none">
            <input
              v-model="appearance.clock.showSeconds"
              type="checkbox"
              class="rounded accent-brand-600"
              @change="emit('dirty')"
            >
            <span>{{ t('Show seconds', '显示秒数') }}</span>
          </label>
        </div>
      </div>

      <!-- Mobile 2-Column Compact Layout -->
      <div class="pt-4 border-t border-fg/10 flex items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-semibold flex items-center gap-2">
            <span>{{ t('Mobile 2-Column Compact Layout', '移动端双列紧凑布局') }}</span>
            <span
              class="text-xs px-2 py-0.5 rounded-full font-medium"
              :class="appearance.mobileCompact
                ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                : 'bg-fg/10 text-fg-dimmed'"
            >
              {{ appearance.mobileCompact ? t('Enabled', '已开启') : t('Disabled', '未开启') }}
            </span>
          </h2>
          <p class="text-xs text-fg-dimmed mt-0.5">
            {{ t('Displays 2 compact service cards per row on phones (<640px) while keeping desktop layout unchanged.', '开启后，手机小屏（<640px）每行显示 2 个紧凑服务卡片，一屏容纳更多图标；桌面端布局不变。') }}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          :aria-checked="appearance.mobileCompact"
          class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none"
          :class="appearance.mobileCompact ? 'bg-brand-600' : 'bg-fg/20'"
          @click="toggleMobileCompact"
        >
          <span
            class="inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform"
            :class="appearance.mobileCompact ? 'translate-x-6' : 'translate-x-1'"
          />
        </button>
      </div>

      <!-- Top Group & Tag Filter Bar -->
      <div class="pt-4 border-t border-fg/10 flex items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-semibold flex items-center gap-2">
            <span>{{ t('Top Group & Tag Filter Bar', '顶部分组与标签切换栏') }}</span>
            <span
              class="text-xs px-2 py-0.5 rounded-full font-medium"
              :class="appearance.groupFilterBar
                ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                : 'bg-fg/10 text-fg-dimmed'"
            >
              {{ appearance.groupFilterBar ? t('Enabled', '已开启') : t('Disabled', '未开启') }}
            </span>
          </h2>
          <p class="text-xs text-fg-dimmed mt-0.5">
            {{ t('Shows a minimalist pill bar at the top of the homepage to quickly filter by group or tag (disabled by default).', '开启后，在首页顶部显示极简分组与标签胶囊条，适合多分组或多标签场景一键筛选切换（默认关闭）。') }}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          :aria-checked="appearance.groupFilterBar"
          class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none"
          :class="appearance.groupFilterBar ? 'bg-brand-600' : 'bg-fg/20'"
          @click="toggleGroupFilterBar"
        >
          <span
            class="inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform"
            :class="appearance.groupFilterBar ? 'translate-x-6' : 'translate-x-1'"
          />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AppearanceConfig, BackgroundMode, WeatherConfig } from '~/types/config'

interface CityResult {
  id: number
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
  timezone?: string
}

interface BingMeta {
  date: string
  title: string
  copyright: string
  imageUrl: string
}

const props = defineProps<{
  appearance: AppearanceConfig
  weather: WeatherConfig
}>()

const emit = defineEmits<{
  dirty: []
}>()

const { t, adminLang } = useAdminI18n()

const bgModeOptions = computed<Array<{ value: BackgroundMode, label: string, icon: string, desc: string }>>(() => [
  { value: 'solid', label: t('Solid Color', '纯色背景'), icon: 'mdi:palette-outline', desc: t('Minimalist, follows theme color', '极简无图，跟随当前主题颜色') },
  { value: 'bing', label: t('Bing Daily', 'Bing 每日壁纸'), icon: 'mdi:image-auto-adjust', desc: t('Auto-cached daily 1080P photo', '凌晨自动缓存当日 1080P 壁纸') },
  { value: 'custom', label: t('Custom URL', '自定义壁纸'), icon: 'mdi:link-variant', desc: t('Any direct image URL', '填入任意图片直链作为背景') },
])

const bingMeta = ref<BingMeta | null>(null)
const refreshingBing = ref(false)
const bingError = ref('')

const cityQuery = ref('')
const searchingCity = ref(false)
const citySearchError = ref('')
const cityResults = ref<CityResult[]>([])

const previewImageUrl = computed(() => {
  if (props.appearance.background.mode === 'bing') {
    return bingMeta.value?.imageUrl || '/api/wallpaper/bing'
  }
  if (props.appearance.background.mode === 'custom') {
    return (props.appearance.background.customUrl || '').trim()
  }
  return ''
})

const previewBlurStyle = computed(() => {
  const blur = props.appearance.background.blur || 0
  return blur > 0 ? { filter: `blur(${blur}px)`, transform: 'scale(1.06)' } : {}
})

async function loadBingMeta() {
  bingError.value = ''
  try {
    bingMeta.value = await $fetch<BingMeta>('/api/wallpaper/bing?meta=1')
  } catch (err: any) {
    bingError.value = err?.data?.statusMessage || t('Failed to load Bing wallpaper metadata', '获取今日 Bing 壁纸信息失败')
  }
}

async function refreshBingWallpaper() {
  refreshingBing.value = true
  bingError.value = ''
  try {
    const res = await $fetch<BingMeta & { ok: boolean }>('/api/admin/wallpaper/bing/refresh', {
      method: 'POST',
    })
    bingMeta.value = res
  } catch (err: any) {
    bingError.value = err?.data?.statusMessage || t('Failed to refresh Bing wallpaper', '刷新 Bing 壁纸失败')
  } finally {
    refreshingBing.value = false
  }
}

function setBgMode(mode: BackgroundMode) {
  if (props.appearance.background.mode === mode) {
    return
  }
  props.appearance.background.mode = mode
  emit('dirty')
  if (mode === 'bing' && !bingMeta.value) {
    loadBingMeta()
  }
}

const hasValidCoords = computed(() =>
  typeof props.weather.latitude === 'number'
  && Number.isFinite(props.weather.latitude)
  && typeof props.weather.longitude === 'number'
  && Number.isFinite(props.weather.longitude),
)

function onCoordInput(field: 'latitude' | 'longitude', raw: string) {
  const trimmed = raw.trim()
  if (!trimmed) {
    props.weather[field] = null
  } else {
    const num = Number(trimmed)
    props.weather[field] = Number.isFinite(num) ? num : null
  }
  emit('dirty')
}

function toggleWeather() {
  props.weather.enabled = !props.weather.enabled
  emit('dirty')
}

function toggleClock() {
  props.appearance.clock.enabled = !props.appearance.clock.enabled
  emit('dirty')
}

function toggleMobileCompact() {
  props.appearance.mobileCompact = !props.appearance.mobileCompact
  emit('dirty')
}

function toggleGroupFilterBar() {
  props.appearance.groupFilterBar = !props.appearance.groupFilterBar
  emit('dirty')
}

async function searchCity() {
  const q = cityQuery.value.trim()
  if (!q) {
    return
  }
  searchingCity.value = true
  citySearchError.value = ''
  try {
    const res = await $fetch<{ results: CityResult[] }>('/api/admin/weather/search', {
      query: { q, lang: adminLang.value },
    })
    cityResults.value = res.results || []
    if (cityResults.value.length === 0) {
      citySearchError.value = t(`No cities matched "${q}". Try another spelling.`, `未找到与「${q}」匹配的城市，可尝试换个关键词或英文名`)
    }
  } catch (err: any) {
    citySearchError.value = err?.data?.statusMessage || t('City search failed, please try again', '搜索城市失败，请稍后重试')
  } finally {
    searchingCity.value = false
  }
}

function selectCity(loc: CityResult) {
  props.weather.locationName = loc.name
  props.weather.latitude = loc.latitude
  props.weather.longitude = loc.longitude
  props.weather.timezone = loc.timezone || 'auto'
  props.weather.enabled = true
  cityResults.value = []
  cityQuery.value = ''
  emit('dirty')
}

onMounted(() => {
  if (props.appearance.background.mode === 'bing') {
    loadBingMeta()
  }
})
</script>
