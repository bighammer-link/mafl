<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-background border border-fg/15 shadow-2xl overflow-hidden">
        <!-- Header -->
        <div class="flex items-center justify-between px-5 py-4 border-b border-fg/10">
          <div>
            <h3 class="text-lg font-semibold">
              {{ t('Choose or Search Logo', '选择或搜索图标') }}
            </h3>
            <p class="text-xs text-fg-dimmed mt-0.5">
              {{ t('Curated self-hosted libraries, Wallos-style web logo search, Iconify vectors, and local uploads', '支持开源图标库、全网搜 Logo（Wallos 风格）、Iconify 矢量图标与本地上传') }}
            </p>
          </div>
          <button
            type="button"
            class="p-2 rounded-xl hover:bg-fg/10 text-fg-dimmed hover:text-fg transition-colors"
            @click="emit('close')"
          >
            <Icon name="mdi:close" class="w-5 h-5" />
          </button>
        </div>

        <!-- Tabs -->
        <div class="flex flex-wrap items-center gap-1.5 px-5 pt-3 pb-2 border-b border-fg/10 bg-fg/[0.02]">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="px-3 py-1.5 rounded-xl text-sm font-medium transition-colors flex items-center gap-1.5"
            :class="activeTab === tab.id
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-fg-dimmed hover:text-fg hover:bg-fg/10'"
            @click="switchTab(tab.id)"
          >
            <Icon :name="tab.icon" class="w-4 h-4" />
            <span>{{ tab.label }}</span>
          </button>

          <label
            v-if="activeTab === 'curated' || activeTab === 'web' || activeTab === 'custom'"
            class="ml-auto flex items-center gap-2 text-xs text-fg-dimmed cursor-pointer select-none py-1"
            :title="t('Download remote image to /app/data/icons/ so icons never break or get hotlink-blocked', '开启后会将远程图片下载到 /app/data/icons/ 并使用站内地址，防止外链失效或防盗链')"
          >
            <input
              v-model="saveLocally"
              type="checkbox"
              class="rounded border-fg/30 accent-brand-600"
            >
            <span>{{ t('Download & save locally', '自动下载保存到本地') }}</span>
          </label>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto p-5 space-y-4">
          <!-- Tab 1: Curated Icons -->
          <div v-if="activeTab === 'curated'" class="space-y-4">
            <form class="flex gap-2" @submit.prevent="searchCurated">
              <input
                v-model="query"
                type="text"
                :placeholder="t('Search curated libraries, e.g. plex, docker, github, immich...', '输入服务英文名或关键词，例如 plex、docker、github、immich...')"
                class="flex-1 px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
              <button
                type="submit"
                :disabled="loading"
                class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50 flex items-center gap-1.5"
              >
                <Icon :name="loading ? 'mdi:loading' : 'mdi:magnify'" class="w-4 h-4" :class="{ 'animate-spin': loading }" />
                <span>{{ t('Search', '搜索') }}</span>
              </button>
            </form>

            <div v-if="errorMsg" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
              {{ errorMsg }}
            </div>

            <div v-if="loading" class="py-12 text-center text-fg-dimmed text-sm">
              <Icon name="mdi:loading" class="w-6 h-6 animate-spin mx-auto mb-2" />
              {{ t('Searching selfh.st & Dashboard Icons...', '正在检索 selfh.st 与 Dashboard Icons 图标库...') }}
            </div>

            <div v-else-if="curatedResults.length" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              <button
                v-for="(item, idx) in curatedResults"
                :key="`${item.image}-${idx}`"
                type="button"
                :disabled="downloadingUrl !== null"
                class="group relative flex flex-col items-center p-3 rounded-xl border border-fg/10 hover:border-brand-500 hover:bg-brand-500/5 transition-all text-center"
                @click="pickRemoteImage(item.image, item.name || query)"
              >
                <div class="w-14 h-14 rounded-xl checkerboard flex items-center justify-center p-1.5 overflow-hidden border border-fg/10">
                  <img
                    :src="item.thumbnail"
                    :alt="item.name || 'logo'"
                    referrerpolicy="no-referrer"
                    loading="lazy"
                    class="w-full h-full object-contain"
                  >
                </div>
                <span class="mt-2 text-xs font-medium line-clamp-1 w-full">{{ item.name }}</span>
                <span class="mt-0.5 text-[10px] px-1.5 py-0.5 rounded bg-fg/10 text-fg-dimmed">
                  {{ item.source === 'selfhst' ? 'selfh.st' : 'dashboard' }}
                </span>
                <div
                  v-if="downloadingUrl === item.image"
                  class="absolute inset-0 rounded-xl bg-background/80 flex items-center justify-center"
                >
                  <Icon name="mdi:loading" class="w-5 h-5 animate-spin text-brand-600" />
                </div>
              </button>
            </div>

            <div v-else class="py-10 text-center text-fg-dimmed text-sm">
              {{ hasSearchedCurated
                ? t('No matches in curated libraries — try "Web Search" or "Iconify"', '图标库未找到匹配项，可切换到「全网搜 Logo」试试')
                : t('Search thousands of crisp transparent self-hosted app logos', '输入服务名点击搜索，从数千个高清透明自托管图标中快速挑选') }}
            </div>
          </div>

          <!-- Tab 2: Web Logo Search -->
          <div v-if="activeTab === 'web'" class="space-y-4">
            <form class="flex flex-wrap gap-2" @submit.prevent="searchWeb">
              <input
                v-model="query"
                type="text"
                :placeholder="t('Enter app or site name (automatically appends logo)', '输入应用或网站名称，自动附加 logo 搜索（如 飞书、NAS、ChatGPT）')"
                class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
              <select
                v-model="webSource"
                class="px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="all">
                  {{ t('Auto (DDG → Brave)', '自动 (DDG → Brave)') }}
                </option>
                <option value="duckduckgo">
                  DuckDuckGo
                </option>
                <option value="brave">
                  Brave Images
                </option>
              </select>
              <button
                type="submit"
                :disabled="loading"
                class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50 flex items-center gap-1.5"
              >
                <Icon :name="loading ? 'mdi:loading' : 'mdi:web'" class="w-4 h-4" :class="{ 'animate-spin': loading }" />
                <span>{{ t('Web Search', '全网搜图') }}</span>
              </button>
            </form>

            <div v-if="errorMsg" class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-sm">
              {{ errorMsg }}
            </div>

            <div v-if="loading" class="py-12 text-center text-fg-dimmed text-sm">
              <Icon name="mdi:loading" class="w-6 h-6 animate-spin mx-auto mb-2" />
              {{ t('Searching transparent PNG logos across the web...', '正在通过搜索引擎检索透明 PNG Logo...') }}
            </div>

            <div v-else-if="webResults.length" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              <button
                v-for="(item, idx) in webResults"
                :key="`${item.image}-${idx}`"
                type="button"
                :disabled="downloadingUrl !== null"
                class="group relative flex flex-col items-center p-3 rounded-xl border border-fg/10 hover:border-brand-500 hover:bg-brand-500/5 transition-all"
                @click="pickRemoteImage(item.image, query)"
              >
                <div class="w-16 h-16 rounded-xl checkerboard flex items-center justify-center p-1.5 overflow-hidden border border-fg/10">
                  <img
                    :src="item.thumbnail"
                    :alt="item.name || 'web logo'"
                    referrerpolicy="no-referrer"
                    loading="lazy"
                    class="w-full h-full object-contain"
                    @error="onImgError"
                  >
                </div>
                <span class="mt-2 text-[11px] text-fg-dimmed line-clamp-1 w-full text-center">
                  {{ item.width && item.height ? `${item.width}×${item.height}` : item.source }}
                </span>
                <div
                  v-if="downloadingUrl === item.image"
                  class="absolute inset-0 rounded-xl bg-background/80 flex items-center justify-center"
                >
                  <Icon name="mdi:loading" class="w-5 h-5 animate-spin text-brand-600" />
                </div>
              </button>
            </div>

            <div v-else class="py-10 text-center text-fg-dimmed text-sm">
              {{ hasSearchedWeb
                ? t('No image results returned. Try switching search engines or uploading locally.', '未获取到图片结果，可切换搜索引擎或使用「图标库 / 本地上传」')
                : t('Search logos from the web (results cached for 1 hour to avoid rate limits)', '输入关键词全网检索 Logo（结果会缓存 1 小时避免触发限流）') }}
            </div>
          </div>

          <!-- Tab 3: Iconify Vector Icons -->
          <div v-if="activeTab === 'iconify'" class="space-y-4">
            <form class="flex gap-2" @submit.prevent="searchIconify">
              <input
                v-model="query"
                type="text"
                :placeholder="t('Search Iconify vector icons, e.g. home, docker, github, server...', '搜索 Iconify 矢量图标，例如 home、docker、github、server...')"
                class="flex-1 px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
              <button
                type="submit"
                :disabled="loading"
                class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50 flex items-center gap-1.5"
              >
                <Icon :name="loading ? 'mdi:loading' : 'mdi:magnify'" class="w-4 h-4" :class="{ 'animate-spin': loading }" />
                <span>{{ t('Search Vectors', '搜索矢量图标') }}</span>
              </button>
            </form>

            <div v-if="errorMsg" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
              {{ errorMsg }}
            </div>

            <div v-if="loading" class="py-12 text-center text-fg-dimmed text-sm">
              <Icon name="mdi:loading" class="w-6 h-6 animate-spin mx-auto mb-2" />
              {{ t('Searching Iconify...', '正在搜索 Iconify...') }}
            </div>

            <div v-else-if="iconifyResults.length" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              <button
                v-for="iconName in iconifyResults"
                :key="iconName"
                type="button"
                class="flex flex-col items-center p-3 rounded-xl border border-fg/10 hover:border-brand-500 hover:bg-brand-500/5 transition-all"
                @click="pickIconName(iconName)"
              >
                <div class="w-12 h-12 rounded-xl bg-fg/5 flex items-center justify-center">
                  <Icon :name="iconName" class="w-8 h-8" />
                </div>
                <span class="mt-2 text-[11px] text-fg-dimmed line-clamp-1 w-full text-center" :title="iconName">
                  {{ iconName }}
                </span>
              </button>
            </div>

            <div v-else class="py-10 text-center text-fg-dimmed text-sm">
              {{ hasSearchedIconify
                ? t('No matching Iconify icons found', '未找到匹配的 Iconify 图标')
                : t('Search Iconify vector icons (natively supported with custom foreground & background colors)', '搜索 Iconify 矢量图标（Mafl 原生支持，可自由调整图标颜色与气泡背景）') }}
            </div>
          </div>

          <!-- Tab 4: Local Upload & Saved Library -->
          <div v-if="activeTab === 'local'" class="space-y-4">
            <label
              class="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-fg/20 hover:border-brand-500 bg-fg/[0.02] hover:bg-brand-500/5 cursor-pointer transition-colors"
            >
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/x-icon,.ico,.svg,.png,.jpg,.jpeg,.webp,.gif"
                class="hidden"
                :disabled="uploading"
                @change="onFileUpload"
              >
              <Icon :name="uploading ? 'mdi:loading' : 'mdi:cloud-upload-outline'" class="w-8 h-8 text-brand-600 mb-2" :class="{ 'animate-spin': uploading }" />
              <span class="text-sm font-medium">{{ uploading ? t('Uploading...', '正在上传...') : t('Click to upload local icon file', '点击上传本地图标文件') }}</span>
              <span class="text-xs text-fg-dimmed mt-1">{{ t('PNG / JPG / WebP / SVG / ICO / GIF (max 5 MB, auto-resized to lightweight WebP)', '支持 PNG / JPG / WebP / SVG / ICO / GIF，最大 5MB，位图自动压缩为轻量 WebP') }}</span>
            </label>

            <div v-if="errorMsg" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
              {{ errorMsg }}
            </div>

            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm font-medium">{{ t('Saved Local Icons', '已保存的本地图标') }} ({{ localIcons.length }})</span>
                <button
                  type="button"
                  class="text-xs text-fg-dimmed hover:text-fg flex items-center gap-1"
                  @click="loadLocalIcons"
                >
                  <Icon name="mdi:refresh" class="w-3.5 h-3.5" />
                  <span>{{ t('Refresh', '刷新') }}</span>
                </button>
              </div>

              <div v-if="localIcons.length" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                <div
                  v-for="item in localIcons"
                  :key="item.filename"
                  class="group relative flex flex-col items-center p-3 rounded-xl border border-fg/10 hover:border-brand-500 hover:bg-brand-500/5 transition-all"
                >
                  <button
                    type="button"
                    class="flex flex-col items-center w-full"
                    @click="emit('select', { url: item.url })"
                  >
                    <div class="w-14 h-14 rounded-xl checkerboard flex items-center justify-center p-1.5 overflow-hidden border border-fg/10">
                      <img :src="item.url" :alt="item.filename" class="w-full h-full object-contain">
                    </div>
                    <span class="mt-2 text-[11px] text-fg-dimmed line-clamp-1 w-full text-center" :title="item.filename">
                      {{ item.filename }}
                    </span>
                  </button>
                  <span
                    v-if="isIconInUse(item.url)"
                    class="absolute top-1.5 left-1.5 text-[9px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-600 dark:text-green-400 font-medium"
                  >
                    {{ t('In Use', '使用中') }}
                  </span>
                  <button
                    type="button"
                    :title="t('Delete this local icon', '删除该本地图标')"
                    class="absolute top-1.5 right-1.5 p-1 rounded-lg bg-background/90 text-fg-dimmed hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity border border-fg/10"
                    @click.stop="removeLocalIcon(item)"
                  >
                    <Icon name="mdi:trash-can-outline" class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div v-else class="py-8 text-center text-fg-dimmed text-sm">
                {{ t('No saved local icons yet. Uploaded or downloaded icons will appear here.', '暂无已保存的本地图标，上传或通过搜索下载后会自动出现在这里') }}
              </div>
            </div>
          </div>

          <!-- Tab 5: Custom URL / Emoji -->
          <div v-if="activeTab === 'custom'" class="space-y-5">
            <div class="p-4 rounded-xl border border-fg/10 space-y-3">
              <div class="text-sm font-medium">
                {{ t('Remote Image URL', '远程图片 URL') }}
              </div>
              <div class="flex gap-2">
                <input
                  v-model="customUrl"
                  type="url"
                  :placeholder="t('https://example.com/logo.png or /api/icons/xxx.webp', 'https://example.com/logo.png 或 /api/icons/xxx.webp')"
                  class="flex-1 px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
                >
                <button
                  type="button"
                  :disabled="!customUrl.trim() || downloadingUrl !== null"
                  class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50"
                  @click="applyCustomUrl"
                >
                  {{ downloadingUrl ? t('Downloading...', '下载中...') : (saveLocally && isHttpUrl(customUrl) ? t('Download & Apply', '下载并应用') : t('Apply', '直接应用')) }}
                </button>
              </div>
            </div>

            <div class="p-4 rounded-xl border border-fg/10 space-y-3">
              <div class="text-sm font-medium">
                {{ t('Emoji or Iconify Name', 'Emoji 或 Iconify 名称') }}
              </div>
              <div class="flex gap-2">
                <input
                  v-model="customName"
                  type="text"
                  :placeholder="t('e.g. 🚀, 🏠, or simple-icons:docker', '例如 🚀、🏠 或 simple-icons:docker')"
                  class="flex-1 px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
                >
                <button
                  type="button"
                  :disabled="!customName.trim()"
                  class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50"
                  @click="pickIconName(customName.trim())"
                >
                  {{ t('Apply', '应用') }}
                </button>
              </div>
            </div>

            <div v-if="errorMsg" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
              {{ errorMsg }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { LocalIconItem, LogoSearchItem } from '~/types/admin'

const props = defineProps<{
  open: boolean
  initialQuery?: string
  usedIconUrls?: string[]
}>()

const emit = defineEmits<{
  close: []
  select: [payload: { url?: string, name?: string }]
}>()

const { t } = useAdminI18n()

type TabId = 'curated' | 'web' | 'iconify' | 'local' | 'custom'

const tabs = computed<Array<{ id: TabId, label: string, icon: string }>>(() => [
  { id: 'curated', label: t('Icon Libraries', '图标库'), icon: 'mdi:apps' },
  { id: 'web', label: t('Web Search', '全网搜 Logo'), icon: 'mdi:image-search-outline' },
  { id: 'iconify', label: t('Iconify Vectors', 'Iconify 矢量'), icon: 'mdi:vector-square' },
  { id: 'local', label: t('Upload / Library', '本地上传 / 已存'), icon: 'mdi:folder-image' },
  { id: 'custom', label: t('URL / Emoji', '直链 / Emoji'), icon: 'mdi:link-variant' },
])

const activeTab = ref<TabId>('curated')
const query = ref('')
const saveLocally = ref(true)
const webSource = ref<'all' | 'duckduckgo' | 'brave'>('all')
const loading = ref(false)
const uploading = ref(false)
const downloadingUrl = ref<string | null>(null)
const errorMsg = ref('')

const curatedResults = ref<LogoSearchItem[]>([])
const webResults = ref<LogoSearchItem[]>([])
const iconifyResults = ref<string[]>([])
const localIcons = ref<LocalIconItem[]>([])

const hasSearchedCurated = ref(false)
const hasSearchedWeb = ref(false)
const hasSearchedIconify = ref(false)

const customUrl = ref('')
const customName = ref('')

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      errorMsg.value = ''
      if (props.initialQuery && props.initialQuery.trim()) {
        query.value = props.initialQuery.trim()
      }
      if (activeTab.value === 'local') {
        loadLocalIcons()
      } else if (activeTab.value === 'curated' && query.value.trim()) {
        searchCurated()
      }
    }
  },
)

function isHttpUrl(val: string): boolean {
  return /^https?:\/\//i.test(val.trim())
}

function switchTab(tab: TabId) {
  activeTab.value = tab
  errorMsg.value = ''
  if (tab === 'local') {
    loadLocalIcons()
  }
}

async function searchCurated() {
  const q = query.value.trim()
  if (!q) {
    return
  }
  loading.value = true
  errorMsg.value = ''
  hasSearchedCurated.value = true
  try {
    const data = await $fetch<{ results: LogoSearchItem[] }>('/api/admin/logos/icons', {
      params: { q },
    })
    curatedResults.value = data.results || []
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || t('Icon library search failed', '图标库搜索失败')
  } finally {
    loading.value = false
  }
}

async function searchWeb() {
  const q = query.value.trim()
  if (!q) {
    return
  }
  loading.value = true
  errorMsg.value = ''
  hasSearchedWeb.value = true
  try {
    const data = await $fetch<{ results: LogoSearchItem[], error?: string }>('/api/admin/logos/web', {
      params: { q, source: webSource.value },
    })
    webResults.value = data.results || []
    if (data.error) {
      errorMsg.value = data.error
    }
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || t('Web logo search failed', '全网搜图请求失败')
  } finally {
    loading.value = false
  }
}

async function searchIconify() {
  const q = query.value.trim()
  if (!q) {
    return
  }
  loading.value = true
  errorMsg.value = ''
  hasSearchedIconify.value = true
  try {
    const data = await $fetch<{ icons: string[], error?: string }>('/api/admin/logos/iconify', {
      params: { q },
    })
    iconifyResults.value = data.icons || []
    if (data.error) {
      errorMsg.value = data.error
    }
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || t('Iconify search failed', 'Iconify 搜索失败')
  } finally {
    loading.value = false
  }
}

async function loadLocalIcons() {
  errorMsg.value = ''
  try {
    const data = await $fetch<{ icons: LocalIconItem[] }>('/api/admin/logos/local')
    localIcons.value = data.icons || []
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || t('Failed to load local icon library', '读取本地图标库失败')
  }
}

async function pickRemoteImage(url: string, hintName?: string) {
  errorMsg.value = ''
  if (!saveLocally.value) {
    emit('select', { url })
    return
  }

  downloadingUrl.value = url
  try {
    const saved = await $fetch<LocalIconItem>('/api/admin/logos/download', {
      method: 'POST',
      body: {
        url,
        name: hintName || 'logo',
      },
    })
    emit('select', { url: saved.url })
  } catch (err: any) {
    errorMsg.value = `${err?.data?.statusMessage || t('Failed to save locally', '下载到本地失败')} (${t('you can uncheck "Download & save locally" to use the remote URL directly', '你也可以取消右上角“自动下载保存到本地”直接使用远程链接')})`
  } finally {
    downloadingUrl.value = null
  }
}

async function applyCustomUrl() {
  const url = customUrl.value.trim()
  if (!url) {
    return
  }
  if (saveLocally.value && isHttpUrl(url)) {
    await pickRemoteImage(url, query.value || 'custom')
  } else {
    emit('select', { url })
  }
}

function pickIconName(name: string) {
  emit('select', { name })
}

async function compressIconFile(file: File): Promise<File> {
  const skipTypes = new Set(['image/svg+xml', 'image/gif', 'image/x-icon', 'image/vnd.microsoft.icon'])
  if (skipTypes.has(file.type) || /\.(svg|gif|ico)$/i.test(file.name)) {
    return file
  }
  try {
    const bitmap = await createImageBitmap(file)
    const maxDim = 192
    let targetW = bitmap.width
    let targetH = bitmap.height
    if (targetW > maxDim || targetH > maxDim) {
      const ratio = Math.min(maxDim / targetW, maxDim / targetH)
      targetW = Math.max(1, Math.round(targetW * ratio))
      targetH = Math.max(1, Math.round(targetH * ratio))
    }

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      bitmap.close()
      return file
    }
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, targetW, targetH)
    const resized = targetW !== bitmap.width || targetH !== bitmap.height
    bitmap.close()

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/webp', 0.86)
    })
    if (blob && (blob.size < file.size || resized)) {
      const base = file.name.replace(/\.[^.]+$/, '') || 'icon'
      return new File([blob], `${base}.webp`, { type: 'image/webp' })
    }
  } catch {
    // Fallback to original file if browser cannot decode
  }
  return file
}

async function onFileUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) {
    return
  }

  uploading.value = true
  errorMsg.value = ''
  try {
    const optimizedFile = await compressIconFile(file)
    const formData = new FormData()
    formData.append('file', optimizedFile)
    const saved = await $fetch<LocalIconItem>('/api/admin/logos/upload', {
      method: 'POST',
      body: formData,
    })
    await loadLocalIcons()
    emit('select', { url: saved.url })
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || t('Upload failed', '上传失败')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

function isIconInUse(url: string): boolean {
  return Boolean(props.usedIconUrls?.includes(url))
}

async function removeLocalIcon(item: LocalIconItem) {
  const inUse = isIconInUse(item.url)
  const msg = inUse
    ? t(
        `Icon "${item.filename}" is currently used by a service card. Deleting it will break that card's icon! Delete anyway?`,
        `图标「${item.filename}」正在被当前配置中的服务卡片使用，删除后对应卡片图标会失效！确认仍要删除吗？`,
      )
    : t(`Delete local icon "${item.filename}"?`, `确认删除本地图标「${item.filename}」吗？`)
  if (!window.confirm(msg)) {
    return
  }
  try {
    await $fetch('/api/admin/logos/local', {
      method: 'DELETE',
      body: { filename: item.filename },
    })
    localIcons.value = localIcons.value.filter((entry) => entry.filename !== item.filename)
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || t('Delete failed', '删除失败')
  }
}

function onImgError(event: Event) {
  const img = event.target as HTMLImageElement
  img.style.opacity = '0.2'
}
</script>

<style scoped>
.checkerboard {
  background-image:
    linear-gradient(45deg, rgba(128, 128, 128, 0.12) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(128, 128, 128, 0.12) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(128, 128, 128, 0.12) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(128, 128, 128, 0.12) 75%);
  background-size: 12px 12px;
  background-position: 0 0, 0 6px, 6px -6px, -6px 0;
}
</style>
