<template>
  <div>
    <!-- Full-screen Background Wallpaper Layer (Home only) -->
    <div v-if="hasWallpaper" class="fixed inset-0 -z-20 overflow-hidden pointer-events-none select-none">
      <img
        ref="wallpaperImgRef"
        :src="wallpaperSrc"
        alt=""
        decoding="async"
        class="w-full h-full object-cover transition-opacity duration-500"
        :class="wallpaperLoaded ? 'opacity-100' : 'opacity-0'"
        :style="wallpaperImageStyle"
        @load="wallpaperLoaded = true"
      >
      <div
        class="absolute inset-0 transition-opacity duration-300"
        :style="{ backgroundColor: `rgba(0, 0, 0, ${overlayAlpha})` }"
      />
    </div>

    <!-- Optional Minimalist Top Clock -->
    <ClientOnly>
      <HomeClock
        v-if="clockConfig?.enabled"
        :clock="clockConfig"
        :has-wallpaper="hasWallpaper"
        :lang="$settings.lang"
      />
    </ClientOnly>

    <!-- Optional Top Group & Tag Filter Bar (Disabled by default) -->
    <div
      v-if="showGroupFilterBar"
      class="pt-6 pb-1 px-2 flex flex-wrap items-center justify-center gap-2"
    >
      <div
        class="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl border backdrop-blur-md"
        :class="hasWallpaper
          ? 'bg-white/75 dark:bg-neutral-900/65 border-white/40 dark:border-white/15 shadow-sm'
          : 'bg-fg/[0.03] border-fg/10'"
      >
        <button
          type="button"
          class="px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
          :class="activeGroupIndex === -1 && !activeTagName
            ? 'bg-brand-600 text-white shadow-sm'
            : 'text-fg-dimmed hover:text-fg hover:bg-fg/10'"
          @click="resetFilters"
        >
          {{ isZh ? '全部' : 'All' }}
        </button>

        <template v-if="groupTabs.length > 1">
          <button
            v-for="tab in groupTabs"
            :key="`g-${tab.index}`"
            type="button"
            class="px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5"
            :class="activeGroupIndex === tab.index
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-fg-dimmed hover:text-fg hover:bg-fg/10'"
            @click="selectGroup(tab.index)"
          >
            <span>{{ tab.label }}</span>
            <span class="text-[10px] opacity-75">{{ tab.count }}</span>
          </button>
        </template>

        <template v-if="allUsedTags.length > 0">
          <span v-if="groupTabs.length > 1" class="w-px h-4 bg-fg/15 mx-0.5" />
          <button
            v-for="tag in allUsedTags"
            :key="`t-${tag}`"
            type="button"
            class="px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1"
            :class="activeTagName === tag
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-fg-dimmed hover:text-fg hover:bg-fg/10'"
            @click="toggleTagFilter(tag)"
          >
            <Icon name="mdi:tag-outline" class="w-3 h-3" />
            <span>{{ tag }}</span>
          </button>
        </template>
      </div>
    </div>

    <Group
      v-for="groupEntry in filteredServices"
      :key="groupEntry.key"
      v-bind="{ ...groupEntry.group, grid: $settings.layout.grid }"
    />
    <Update v-if="$settings.checkUpdates" />

    <!-- Subtle Bing Copyright Caption (Bottom Left) -->
    <div
      v-if="bgMode === 'bing' && bingCaption"
      class="fixed bottom-5 left-5 z-20 hidden md:block max-w-md px-3 py-1.5 rounded-full bg-black/35 hover:bg-black/60 backdrop-blur-md text-[11px] text-white/80 hover:text-white truncate transition-colors"
      :title="bingCaption"
    >
      {{ bingCaption }}
    </div>

    <!-- Bottom Right Floating Bar: Weather + Admin Gear -->
    <div class="fixed bottom-5 right-5 z-30 flex items-center gap-2.5">
      <ClientOnly>
        <WeatherWidget
          v-if="weatherEnabled"
          :enabled="weatherEnabled"
          :has-wallpaper="hasWallpaper"
          :lang="$settings.lang"
        />
      </ClientOnly>
      <NuxtLink
        v-if="adminEnabled"
        to="/admin"
        :title="isZh ? '后台管理' : 'Admin Panel'"
        class="h-10 w-10 rounded-full backdrop-blur-md border shadow-sm flex items-center justify-center transition-all"
        :class="hasWallpaper
          ? 'bg-white/80 dark:bg-neutral-900/70 border-white/40 dark:border-white/15 text-fg-dimmed hover:text-fg hover:bg-white/95 dark:hover:bg-neutral-900/90'
          : 'bg-background/85 border-fg/15 text-fg-dimmed opacity-60 hover:opacity-100 hover:text-fg hover:border-brand-500'"
      >
        <Icon name="mdi:cog-outline" class="w-5 h-5 block" />
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
const { $services, $settings } = useNuxtApp()
const wallpaperImgRef = ref<HTMLImageElement | null>(null)
const wallpaperLoaded = ref(false)

if ($settings.error) {
  throw createError({
    message: $settings.error,
  })
}

const isZh = computed(() => $settings.lang === 'zh')
const adminEnabled = computed(() => Boolean($settings.adminEnabled))
const bgConfig = computed(() => $settings.appearance?.background)
const bgMode = computed(() => bgConfig.value?.mode || 'solid')
const customBgUrl = computed(() => (bgConfig.value?.customUrl || '').trim())
const hasWallpaper = computed(() =>
  bgMode.value === 'bing' || (bgMode.value === 'custom' && customBgUrl.value.length > 0),
)

const bingDateTag = computed(() => $settings.bingMeta?.date || '')
const bingCaption = computed(() => $settings.bingMeta?.copyright || $settings.bingMeta?.title || '')

const wallpaperSrc = computed(() => {
  if (bgMode.value === 'bing') {
    return bingDateTag.value
      ? `/api/wallpaper/bing?d=${encodeURIComponent(bingDateTag.value)}`
      : '/api/wallpaper/bing'
  }
  return customBgUrl.value
})

const overlayAlpha = computed(() => {
  const pct = bgConfig.value?.overlayOpacity ?? 35
  return Math.min(85, Math.max(0, pct)) / 100
})

const wallpaperImageStyle = computed(() => {
  const blur = Math.min(24, Math.max(0, bgConfig.value?.blur ?? 2))
  return blur > 0
    ? { filter: `blur(${blur}px)`, transform: 'scale(1.06)' }
    : {}
})

const clockConfig = computed(() => $settings.appearance?.clock)
const mobileCompact = computed(() => Boolean($settings.appearance?.mobileCompact))
const groupFilterBarEnabled = computed(() => Boolean($settings.appearance?.groupFilterBar))

const activeGroupIndex = ref(-1)
const activeTagName = ref('')

const groupTabs = computed(() =>
  ($services || []).map((g, index) => ({
    index,
    label: g.title || (isZh.value ? `分组 ${index + 1}` : `Group ${index + 1}`),
    count: g.items.length,
  })),
)

const allUsedTags = computed(() => {
  const tags = new Set<string>()
  for (const group of $services || []) {
    for (const item of group.items) {
      for (const t of item.tags || []) {
        const name = typeof t === 'string' ? t : t?.name
        if (name) {
          tags.add(name)
        }
      }
    }
  }
  return Array.from(tags)
})

const showGroupFilterBar = computed(() =>
  groupFilterBarEnabled.value && (groupTabs.value.length > 1 || allUsedTags.value.length > 0),
)

const filteredServices = computed(() => {
  const list: Array<{ key: number, group: (typeof $services)[number] }> = []
  const tagFilter = activeTagName.value

  ;($services || []).forEach((group, idx) => {
    if (groupFilterBarEnabled.value && activeGroupIndex.value !== -1 && activeGroupIndex.value !== idx) {
      return
    }
    if (groupFilterBarEnabled.value && tagFilter) {
      const items = group.items.filter((item) =>
        (item.tags || []).some((t) => (typeof t === 'string' ? t : t?.name) === tagFilter),
      )
      if (items.length > 0) {
        list.push({ key: idx, group: { ...group, items } })
      }
      return
    }
    list.push({ key: idx, group })
  })

  return list
})

function resetFilters() {
  activeGroupIndex.value = -1
  activeTagName.value = ''
}

function selectGroup(idx: number) {
  activeGroupIndex.value = activeGroupIndex.value === idx ? -1 : idx
}

function toggleTagFilter(tag: string) {
  activeTagName.value = activeTagName.value === tag ? '' : tag
}

const weatherEnabled = computed(() =>
  Boolean($settings.weather?.enabled && $settings.weather.latitude !== null && $settings.weather.longitude !== null),
)

provide('maflHasWallpaper', hasWallpaper)
provide('maflMobileCompact', mobileCompact)

onMounted(() => {
  // Handle instant display when browser served wallpaper from disk cache before hydration
  if (wallpaperImgRef.value?.complete && wallpaperImgRef.value.naturalWidth > 0) {
    wallpaperLoaded.value = true
  }
})
</script>
