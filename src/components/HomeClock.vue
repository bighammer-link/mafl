<template>
  <div v-if="clock?.enabled" class="pt-10 pb-2 text-center select-none">
    <div
      class="text-5xl sm:text-6xl font-light tracking-tight tabular-nums leading-none"
      :class="hasWallpaper ? 'text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]' : 'text-fg'"
    >
      {{ timeText }}
    </div>
    <div
      v-if="sublineText"
      class="mt-2.5 text-sm sm:text-base font-normal tracking-wide"
      :class="hasWallpaper ? 'text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]' : 'text-fg-dimmed'"
    >
      {{ sublineText }}
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ClockConfig } from '~/types/config'

const props = defineProps<{
  clock?: ClockConfig
  hasWallpaper?: boolean
  lang?: string
}>()

const LOCALE_ISO_MAP: Record<string, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  ru: 'ru-RU',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  pl: 'pl-PL',
  hi: 'hi-IN',
  ar: 'ar-SA',
  gr: 'el-GR',
  nl: 'nl-NL',
}

const now = ref(new Date())
let timer: ReturnType<typeof setInterval> | null = null

const isZh = computed(() => props.lang === 'zh')
const localeIso = computed(() => LOCALE_ISO_MAP[props.lang || 'en'] || 'en-US')

const timeText = computed(() => {
  const d = now.value
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  if (props.clock?.showSeconds) {
    const ss = String(d.getSeconds()).padStart(2, '0')
    return `${hh}:${mm}:${ss}`
  }
  return `${hh}:${mm}`
})

const greetingText = computed(() => {
  const h = now.value.getHours()
  if (isZh.value) {
    if (h < 6) return '夜深了'
    if (h < 9) return '早上好'
    if (h < 12) return '上午好'
    if (h < 14) return '中午好'
    if (h < 18) return '下午好'
    return '晚上好'
  }
  if (h < 6) return 'Good night'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
})

const dateText = computed(() => {
  try {
    return new Intl.DateTimeFormat(localeIso.value, {
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    }).format(now.value)
  } catch {
    return now.value.toDateString()
  }
})

const sublineText = computed(() => {
  const parts: string[] = []
  if (props.clock?.showDate !== false) {
    parts.push(dateText.value)
  }
  if (props.clock?.showGreeting !== false) {
    parts.push(greetingText.value)
  }
  return parts.join(' · ')
})

onMounted(() => {
  now.value = new Date()
  const intervalMs = props.clock?.showSeconds ? 1000 : 5000
  timer = setInterval(() => {
    now.value = new Date()
  }, intervalMs)
})

onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
})
</script>
