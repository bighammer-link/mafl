<template>
  <div v-if="weather" class="relative" @mouseenter="hoverOpen = true" @mouseleave="hoverOpen = false">
    <!-- Expanded Details Popover -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 translate-y-1 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-1 scale-95"
    >
      <div
        v-if="expanded"
        class="absolute bottom-full right-0 mb-2.5 w-64 p-4 rounded-2xl border shadow-xl backdrop-blur-xl"
        :class="hasWallpaper
          ? 'bg-white/88 dark:bg-neutral-900/88 border-white/40 dark:border-white/15 text-fg'
          : 'bg-background/95 border-fg/15 text-fg'"
      >
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-fg/10">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
              <Icon :name="weather.icon" class="w-6 h-6" />
            </div>
            <div class="min-w-0">
              <div class="text-sm font-semibold truncate">
                {{ weather.locationName }}
              </div>
              <div class="text-xs text-fg-dimmed">
                {{ weather.conditionText }}
              </div>
            </div>
          </div>
          <div class="text-2xl font-bold tracking-tight flex-shrink-0">
            {{ weather.temperature }}<span class="text-sm font-medium">{{ weather.unitSymbol }}</span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 py-3 text-xs">
          <div class="p-2 rounded-xl bg-fg/[0.04]">
            <div class="text-[11px] text-fg-dimmed">
              {{ isZh ? '今日温差' : 'High / Low' }}
            </div>
            <div class="font-medium mt-0.5">
              <template v-if="weather.tempMin !== null && weather.tempMax !== null">
                {{ weather.tempMin }}° ~ {{ weather.tempMax }}°
              </template>
              <template v-else>
                --
              </template>
            </div>
          </div>
          <div class="p-2 rounded-xl bg-fg/[0.04]">
            <div class="text-[11px] text-fg-dimmed">
              {{ isZh ? '体感温度' : 'Feels like' }}
            </div>
            <div class="font-medium mt-0.5">
              {{ weather.apparentTemperature }}{{ weather.unitSymbol }}
            </div>
          </div>
          <div class="p-2 rounded-xl bg-fg/[0.04]">
            <div class="text-[11px] text-fg-dimmed">
              {{ isZh ? '相对湿度' : 'Humidity' }}
            </div>
            <div class="font-medium mt-0.5">
              {{ weather.humidity }}%
            </div>
          </div>
          <div class="p-2 rounded-xl bg-fg/[0.04]">
            <div class="text-[11px] text-fg-dimmed">
              {{ isZh ? '风速' : 'Wind' }}
            </div>
            <div class="font-medium mt-0.5">
              {{ weather.windSpeed }} {{ weather.windUnit }}
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between text-[11px] text-fg-dimmed pt-1 border-t border-fg/10">
          <span>Open-Meteo</span>
          <button
            type="button"
            class="inline-flex items-center gap-1 hover:text-fg transition-colors"
            :disabled="loading"
            @click.stop="loadWeather"
          >
            <Icon name="mdi:refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
            <span>{{ isZh ? '刷新' : 'Refresh' }}</span>
          </button>
        </div>
      </div>
    </Transition>

    <!-- Compact Pill Trigger -->
    <button
      type="button"
      class="h-10 px-3.5 rounded-full backdrop-blur-md border shadow-sm flex items-center gap-2 text-xs font-medium transition-all"
      :class="hasWallpaper
        ? 'bg-white/80 dark:bg-neutral-900/70 border-white/40 dark:border-white/15 text-fg hover:bg-white/95 dark:hover:bg-neutral-900/90'
        : 'bg-background/85 border-fg/15 text-fg hover:border-brand-500/60'"
      @click="pinnedOpen = !pinnedOpen"
    >
      <Icon :name="weather.icon" class="w-4 h-4 text-brand-600 dark:text-brand-400 flex-shrink-0" />
      <span class="max-w-[76px] truncate">{{ weather.locationName }}</span>
      <span class="font-semibold">{{ weather.temperature }}{{ weather.unitSymbol }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
interface WeatherData {
  enabled: boolean
  locationName: string
  temperature: number
  apparentTemperature: number
  humidity: number
  windSpeed: number
  tempMax: number | null
  tempMin: number | null
  conditionText: string
  icon: string
  unitSymbol: string
  windUnit: string
  updatedAt: number
}

const props = defineProps<{
  enabled: boolean
  hasWallpaper?: boolean
  lang?: string
}>()

const isZh = computed(() => props.lang === 'zh')

const weather = ref<WeatherData | null>(null)
const loading = ref(false)
const hoverOpen = ref(false)
const pinnedOpen = ref(false)

const expanded = computed(() => hoverOpen.value || pinnedOpen.value)

async function loadWeather() {
  if (!props.enabled) {
    weather.value = null
    return
  }
  loading.value = true
  try {
    const res = await $fetch<WeatherData>('/api/weather')
    weather.value = res?.enabled ? res : null
  } catch {
    // Non-blocking widget: silently ignore transient failures
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (props.enabled) {
    loadWeather()
  }
})
</script>
