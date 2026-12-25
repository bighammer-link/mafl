<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-background border border-fg/15 shadow-2xl overflow-hidden">
        <!-- Header -->
        <div class="flex items-center justify-between px-5 py-4 border-b border-fg/10">
          <div class="flex items-center gap-3">
            <h3 class="text-lg font-semibold">
              {{ isEdit ? t('Edit Service', '编辑服务') : t('Add Service', '新增服务') }}
            </h3>
            <button
              type="button"
              role="switch"
              :aria-checked="serviceEnabled"
              class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-fg/15 text-xs"
              @click="serviceEnabled = !serviceEnabled"
            >
              <span
                class="relative inline-flex h-4 w-7 items-center rounded-full transition-colors"
                :class="serviceEnabled ? 'bg-brand-600' : 'bg-fg/20'"
              >
                <span
                  class="inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform"
                  :class="serviceEnabled ? 'translate-x-3.5' : 'translate-x-0.5'"
                />
              </span>
              <span class="text-fg-dimmed">{{ serviceEnabled ? t('Visible', '首页显示') : t('Hidden', '已隐藏') }}</span>
            </button>
          </div>
          <button
            type="button"
            class="p-2 rounded-xl hover:bg-fg/10 text-fg-dimmed hover:text-fg"
            @click="emit('close')"
          >
            <Icon name="mdi:close" class="w-5 h-5" />
          </button>
        </div>

        <!-- Form body -->
        <div class="flex-1 overflow-y-auto p-5 space-y-5">
          <!-- Live Card Preview -->
          <div class="p-4 rounded-2xl border border-fg/10 bg-fg/[0.03]">
            <div class="text-xs text-fg-dimmed mb-2 flex items-center justify-between gap-2">
              <span>{{ t('Live Card Preview', '首页卡片实时预览') }}</span>
              <span v-if="iconUrl.trim()" class="font-mono text-[11px] truncate max-w-[260px]">{{ iconUrl.trim() }}</span>
              <span v-else-if="iconName.trim()" class="font-mono text-[11px]">{{ iconName.trim() }}</span>
            </div>
            <div class="group px-3.5 py-3 flex items-center gap-3.5 rounded-2xl bg-background border border-fg/10">
              <div class="flex-shrink-0 flex">
                <div class="self-center w-14 h-14">
                  <ServiceBaseIcon v-if="hasIcon" v-bind="previewIcon" />
                  <div
                    v-else
                    class="w-full h-full rounded-2xl border border-dashed border-fg/20 flex items-center justify-center text-fg-dimmed"
                  >
                    <Icon name="mdi:image-outline" class="w-6 h-6" />
                  </div>
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[15px] font-semibold tracking-[-0.01em] line-clamp-1 flex items-center gap-2">
                  <span>{{ form.title || t('Untitled Service', '未命名服务') }}</span>
                  <span
                    v-if="statusEnabled"
                    class="inline-block w-2.5 h-2.5 rounded-full bg-green-500"
                    :title="t('Status check enabled', '状态检测已启用')"
                  />
                </div>
                <p class="text-xs text-fg-dimmed line-clamp-1 mt-0.5">
                  {{ form.description || form.link || t('Service description...', '服务简介...') }}
                </p>
                <div v-if="previewTags.length" class="flex flex-wrap gap-1 mt-1.5">
                  <ServiceBaseTag
                    v-for="tag in previewTags"
                    :key="tag.name"
                    :tag="tag"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Basic Fields -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-fg-dimmed mb-1">{{ t('Title', '标题') }}</label>
              <input
                v-model="form.title"
                type="text"
                :placeholder="t('e.g. Nextcloud, Jellyfin, NAS', '例如 Nextcloud、Plex、NAS')"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
            </div>
            <div>
              <label class="block text-xs font-medium text-fg-dimmed mb-1">{{ t('Group', '所属分组') }}</label>
              <select
                v-model.number="selectedGroupIndex"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
                <option v-for="(g, idx) in groupTitles" :key="idx" :value="idx">
                  {{ g || t(`Untitled Group #${idx + 1}`, `未命名分组 #${idx + 1}`) }}
                </option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium text-fg-dimmed mb-1">{{ t('Target URL (link)', '访问链接 (URL)') }}</label>
              <input
                v-model="form.link"
                type="text"
                placeholder="https://example.com"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium text-fg-dimmed mb-1">{{ t('Description', '简介描述') }}</label>
              <input
                v-model="form.description"
                type="text"
                :placeholder="t('Short summary of this service', '简短说明这个服务的用途')"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
            </div>
          </div>

          <!-- Icon Section -->
          <div class="p-4 rounded-2xl border border-fg/10 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-sm font-semibold">{{ t('Icon', '图标设置') }}</span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium flex items-center gap-1.5"
                  @click="logoPickerOpen = true"
                >
                  <Icon name="mdi:image-search-outline" class="w-4 h-4" />
                  <span>{{ t('Search / Upload Logo', '搜索 / 上传图标') }}</span>
                </button>
                <button
                  v-if="hasIcon"
                  type="button"
                  class="px-2.5 py-1.5 rounded-xl bg-fg/10 hover:bg-red-500/15 hover:text-red-500 text-xs"
                  @click="clearIcon"
                >
                  {{ t('Clear', '清空') }}
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">{{ t('Image URL (icon.url)', '图片地址 (icon.url)') }}</label>
                <input
                  v-model="iconUrl"
                  type="text"
                  :placeholder="t('/api/icons/xxx.webp or https://...', '/api/icons/xxx.webp 或 https://...')"
                  class="w-full px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-xs font-mono"
                >
              </div>
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">{{ t('Iconify / Emoji (icon.name)', 'Iconify / Emoji (icon.name)') }}</label>
                <input
                  v-model="iconName"
                  type="text"
                  :placeholder="t('simple-icons:docker or 🚀', 'simple-icons:docker 或 🚀')"
                  class="w-full px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-xs font-mono"
                >
              </div>
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">{{ t('Background Color', '背景色 (background)') }}</label>
                <div class="flex gap-2">
                  <input
                    v-model="iconBackground"
                    type="text"
                    :placeholder="t('Optional, e.g. #ffffff or #1e293b', '留空默认，如 #ffffff 或 #1e293b')"
                    class="flex-1 px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-xs font-mono"
                  >
                  <input
                    type="color"
                    :value="isHexColor(iconBackground) ? iconBackground : '#ffffff'"
                    class="w-8 h-8 rounded-lg border border-fg/15 bg-transparent cursor-pointer"
                    @input="iconBackground = ($event.target as HTMLInputElement).value"
                  >
                </div>
              </div>
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">{{ t('Icon Color (Iconify only)', '图标色 (仅对 Iconify 有效)') }}</label>
                <div class="flex gap-2">
                  <input
                    v-model="iconColor"
                    type="text"
                    :placeholder="t('e.g. #3dbcf3', '如 #3dbcf3')"
                    class="flex-1 px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-xs font-mono"
                  >
                  <input
                    type="color"
                    :value="isHexColor(iconColor) ? iconColor : '#609966'"
                    class="w-8 h-8 rounded-lg border border-fg/15 bg-transparent cursor-pointer"
                    @input="iconColor = ($event.target as HTMLInputElement).value"
                  >
                </div>
              </div>
            </div>

            <label class="inline-flex items-center gap-2 text-xs text-fg-dimmed cursor-pointer select-none">
              <input v-model="iconWrap" type="checkbox" class="rounded accent-brand-600">
              <span>{{ t('Enable inner padding wrap (wrap: true, ideal for transparent logos)', '启用气泡内边距包裹 (wrap: true，适合无留白的透明 Logo)') }}</span>
            </label>
          </div>

          <!-- Tags & Behaviour -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-fg-dimmed mb-1.5">{{ t('Tags', '标签 (Tags)') }}</label>
              <div v-if="availableTags.length" class="flex flex-wrap gap-1.5">
                <button
                  v-for="tag in availableTags"
                  :key="tag.name"
                  type="button"
                  class="px-2.5 py-1 rounded-full text-xs border transition-all"
                  :class="selectedTags.includes(tag.name)
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-fg/5 border-fg/15 text-fg-dimmed hover:text-fg'"
                  @click="toggleTag(tag.name)"
                >
                  {{ tag.name }}
                </button>
              </div>
              <p v-else class="text-xs text-fg-dimmed">
                {{ t('Create global tags under the Tags tab first', '可在“标签管理”页添加常用标签') }}
              </p>
            </div>
            <div>
              <label class="block text-xs font-medium text-fg-dimmed mb-1">{{ t('Link Target (target)', '打开方式 (target)') }}</label>
              <select
                v-model="targetValue"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
                <option value="">
                  {{ t('Use global default', '跟随全局设置') }}
                </option>
                <option value="_blank">
                  {{ t('New Tab (_blank)', '新标签页 (_blank)') }}
                </option>
                <option value="_self">
                  {{ t('Same Tab (_self)', '当前页面 (_self)') }}
                </option>
              </select>
            </div>
          </div>

          <!-- Status Ping -->
          <div class="p-4 rounded-2xl border border-fg/10 space-y-3">
            <label class="flex items-center gap-2 text-sm font-medium cursor-pointer select-none">
              <input v-model="statusEnabled" type="checkbox" class="rounded accent-brand-600">
              <span>{{ t('Enable Online Status Ping', '启用在线状态检测 (Status Ping)') }}</span>
            </label>
            <div v-if="statusEnabled" class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">{{ t('Interval (seconds)', '检测间隔 (秒)') }}</label>
                <input
                  v-model.number="statusInterval"
                  type="number"
                  min="5"
                  placeholder="60"
                  class="w-full px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                >
              </div>
              <label class="flex items-center gap-2 text-xs text-fg-dimmed cursor-pointer self-end pb-2">
                <input v-model="statusAnimation" type="checkbox" class="rounded accent-brand-600">
                <span>{{ t('Pulse animation', '开启状态呼吸动画') }}</span>
              </label>
            </div>
          </div>

          <!-- Advanced (Special Service Types) -->
          <details class="p-4 rounded-2xl border border-fg/10">
            <summary class="text-xs font-medium text-fg-dimmed cursor-pointer select-none">
              {{ t('Advanced (Built-in Service Types / options / secrets)', '高级选项（特殊插件服务类型 / options / secrets）') }}
            </summary>
            <div class="mt-3 space-y-3">
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">{{ t('Service Type (type)', '服务类型 (type)') }}</label>
                <select
                  v-model="serviceType"
                  class="w-full px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 text-xs"
                >
                  <option value="">
                    {{ t('Standard Service (default)', '普通服务 (默认)') }}
                  </option>
                  <option value="ip-api">
                    ip-api
                  </option>
                  <option value="openweathermap">
                    openweathermap
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">options (JSON)</label>
                <textarea
                  v-model="optionsJson"
                  rows="2"
                  placeholder="{}"
                  class="w-full px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 text-xs font-mono"
                />
              </div>
              <div>
                <label class="block text-xs text-fg-dimmed mb-1">secrets (JSON)</label>
                <textarea
                  v-model="secretsJson"
                  rows="2"
                  placeholder="{}"
                  class="w-full px-3 py-1.5 rounded-xl bg-fg/5 border border-fg/15 text-xs font-mono"
                />
              </div>
            </div>
          </details>

          <div v-if="validationError" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
            {{ validationError }}
          </div>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-end gap-2 px-5 py-4 border-t border-fg/10 bg-fg/[0.02]">
          <button
            type="button"
            class="px-4 py-2 rounded-xl border border-fg/15 hover:bg-fg/5 text-sm"
            @click="emit('close')"
          >
            {{ t('Cancel', '取消') }}
          </button>
          <button
            type="button"
            class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
            @click="handleSubmit"
          >
            {{ isEdit ? t('Apply Changes', '确认修改') : t('Add to Group', '添加到分组') }}
          </button>
        </div>
      </div>

      <AdminLogoPickerModal
        :open="logoPickerOpen"
        :initial-query="form.title || ''"
        :used-icon-urls="usedIconUrls"
        @close="logoPickerOpen = false"
        @select="onLogoSelected"
      />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { Tag } from '~/types'
import type { AdminService } from '~/types/admin'

const props = defineProps<{
  open: boolean
  isEdit: boolean
  service?: AdminService | null
  groupIndex: number
  groupTitles: string[]
  availableTags: Tag[]
  usedIconUrls?: string[]
}>()

const emit = defineEmits<{
  close: []
  save: [payload: { service: AdminService, groupIndex: number }]
}>()

const { t } = useAdminI18n()

const logoPickerOpen = ref(false)
const validationError = ref('')

const selectedGroupIndex = ref(0)
const serviceEnabled = ref(true)
const form = reactive<{
  title: string
  description: string
  link: string
}>({
  title: '',
  description: '',
  link: '',
})

const iconUrl = ref('')
const iconName = ref('')
const iconWrap = ref(true)
const iconBackground = ref('')
const iconColor = ref('')

const targetValue = ref<'' | '_blank' | '_self' | '_parent' | '_top'>('')
const selectedTags = ref<string[]>([])

const statusEnabled = ref(false)
const statusInterval = ref<number | undefined>(60)
const statusAnimation = ref(true)

const serviceType = ref('')
const optionsJson = ref('')
const secretsJson = ref('')

watch(
  () => [props.open, props.service, props.groupIndex] as const,
  ([isOpen]) => {
    if (!isOpen) {
      return
    }
    validationError.value = ''
    selectedGroupIndex.value = props.groupIndex

    const s = props.service
    serviceEnabled.value = s?.enabled !== false
    form.title = s?.title || ''
    form.description = s?.description || ''
    form.link = s?.link || ''

    iconUrl.value = s?.icon?.url || ''
    iconName.value = s?.icon?.name || ''
    iconWrap.value = s?.icon?.wrap ?? true
    iconBackground.value = s?.icon?.background || ''
    iconColor.value = s?.icon?.color || ''

    targetValue.value = s?.target || ''
    selectedTags.value = [...(s?.tags || [])]

    statusEnabled.value = Boolean(s?.status?.enabled)
    statusInterval.value = s?.status?.interval ?? 60
    statusAnimation.value = s?.status?.animation ?? true

    serviceType.value = s?.type || ''
    optionsJson.value = s?.options ? JSON.stringify(s.options, null, 2) : ''
    secretsJson.value = s?.secrets ? JSON.stringify(s.secrets, null, 2) : ''
  },
  { immediate: true },
)

const hasIcon = computed(() => Boolean(iconUrl.value.trim() || iconName.value.trim()))

const previewIcon = computed(() => ({
  url: iconUrl.value.trim() || undefined,
  name: iconName.value.trim() || undefined,
  wrap: iconWrap.value,
  background: iconBackground.value.trim() || undefined,
  color: iconColor.value.trim() || undefined,
}))

const previewTags = computed<Tag[]>(() =>
  selectedTags.value.map((name) =>
    props.availableTags.find((t) => t.name === name) || { name, color: 'blue' },
  ),
)

function isHexColor(val: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(val.trim())
}

function toggleTag(name: string) {
  if (selectedTags.value.includes(name)) {
    selectedTags.value = selectedTags.value.filter((t) => t !== name)
  } else {
    selectedTags.value = [...selectedTags.value, name]
  }
}

function clearIcon() {
  iconUrl.value = ''
  iconName.value = ''
  iconBackground.value = ''
  iconColor.value = ''
}

function onLogoSelected(payload: { url?: string, name?: string }) {
  if (payload.url) {
    iconUrl.value = payload.url
    iconName.value = ''
  } else if (payload.name) {
    iconName.value = payload.name
    iconUrl.value = ''
  }
  logoPickerOpen.value = false
}

function handleSubmit() {
  validationError.value = ''

  if (!form.title.trim() && !serviceType.value) {
    validationError.value = t('Please enter a service title', '请填写服务标题')
    return
  }

  let parsedOptions: Record<string, any> | undefined
  let parsedSecrets: Record<string, any> | undefined

  if (optionsJson.value.trim()) {
    try {
      parsedOptions = JSON.parse(optionsJson.value)
    } catch {
      validationError.value = t('Invalid JSON in advanced options field', '高级选项中的 options JSON 格式无效')
      return
    }
  }

  if (secretsJson.value.trim()) {
    try {
      parsedSecrets = JSON.parse(secretsJson.value)
    } catch {
      validationError.value = t('Invalid JSON in advanced secrets field', '高级选项中的 secrets JSON 格式无效')
      return
    }
  }

  const next: AdminService = {}
  if (!serviceEnabled.value) {
    next.enabled = false
  }
  if (serviceType.value) {
    next.type = serviceType.value
  }
  if (form.title.trim()) {
    next.title = form.title.trim()
  }
  if (form.description.trim()) {
    next.description = form.description.trim()
  }
  if (form.link.trim()) {
    next.link = form.link.trim()
  }
  if (targetValue.value) {
    next.target = targetValue.value
  }

  if (hasIcon.value) {
    next.icon = {
      ...(iconUrl.value.trim() ? { url: iconUrl.value.trim() } : {}),
      ...(iconName.value.trim() ? { name: iconName.value.trim() } : {}),
      wrap: iconWrap.value,
      ...(iconBackground.value.trim() ? { background: iconBackground.value.trim() } : {}),
      ...(iconColor.value.trim() ? { color: iconColor.value.trim() } : {}),
    }
  }

  if (statusEnabled.value) {
    next.status = {
      enabled: true,
      ...(statusInterval.value ? { interval: Number(statusInterval.value) } : {}),
      animation: statusAnimation.value,
    }
  }

  if (selectedTags.value.length > 0) {
    next.tags = [...selectedTags.value]
  }
  if (parsedOptions) {
    next.options = parsedOptions
  }
  if (parsedSecrets) {
    next.secrets = parsedSecrets
  }

  emit('save', {
    service: next,
    groupIndex: selectedGroupIndex.value,
  })
}
</script>
