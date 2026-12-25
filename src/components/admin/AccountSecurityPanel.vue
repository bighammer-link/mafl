<template>
  <div class="max-w-2xl space-y-5">
    <!-- Current Account Status -->
    <div class="p-5 rounded-2xl border border-fg/10 bg-fg/[0.02] flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-2xl bg-brand-600/15 text-brand-600 flex items-center justify-center">
          <Icon name="mdi:account-shield-outline" class="w-6 h-6" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-base font-semibold font-mono">{{ currentUsername }}</span>
            <span
              class="text-[11px] px-2 py-0.5 rounded-full font-medium"
              :class="credentialSource === 'file'
                ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'"
            >
              {{ credentialSource === 'file'
                ? t('Persisted Credentials (admin-auth.json)', '后台独立凭证 (admin-auth.json)')
                : t('Initial Env Credentials', '环境变量初始凭证') }}
            </span>
          </div>
          <p class="text-xs text-fg-dimmed mt-0.5">
            <template v-if="updatedAt">
              {{ t('Last updated:', '上次修改时间：') }} {{ formatTime(updatedAt) }}
            </template>
            <template v-else>
              {{ t('Currently using initial credentials from environment variables. You can update and persist them below.', '当前使用容器环境变量中的初始账号和密码，可在下方直接修改并持久化保存。') }}
            </template>
          </p>
        </div>
      </div>
    </div>

    <!-- Edit Credentials Form -->
    <form class="p-5 rounded-2xl border border-fg/10 space-y-4" @submit.prevent="handleSubmit">
      <div>
        <h2 class="text-base font-semibold">
          {{ t('Update Admin Username & Password', '修改管理员账号与密码') }}
        </h2>
        <p class="text-xs text-fg-dimmed mt-0.5">
          {{ t('Saved securely with salted scrypt hashing. Existing sessions on other devices are invalidated immediately while keeping your current session signed in.', '修改后会立即加密保存至数据目录（scrypt 加盐哈希），并使其他设备的旧登录态失效，当前浏览器自动保持登录。') }}
        </p>
      </div>

      <div class="space-y-3.5 pt-1">
        <!-- Current Password -->
        <div>
          <label class="block text-xs font-medium text-fg-dimmed mb-1">
            {{ t('Current Password', '当前密码') }} <span class="text-red-500">*</span>
          </label>
          <div class="relative">
            <input
              v-model="currentPassword"
              :type="showCurrentPwd ? 'text' : 'password'"
              autocomplete="current-password"
              :placeholder="t('Enter current password to verify identity', '请输入当前登录密码以验证身份')"
              class="w-full pl-3.5 pr-10 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
            >
            <button
              type="button"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-fg-dimmed hover:text-fg"
              :title="showCurrentPwd ? t('Hide password', '隐藏密码') : t('Show password', '显示密码')"
              @click="showCurrentPwd = !showCurrentPwd"
            >
              <Icon :name="showCurrentPwd ? 'mdi:eye-off-outline' : 'mdi:eye-outline'" class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- New Username -->
        <div>
          <label class="block text-xs font-medium text-fg-dimmed mb-1">
            {{ t('Admin Username', '管理员账号') }} <span class="text-red-500">*</span>
          </label>
          <input
            v-model="newUsername"
            type="text"
            autocomplete="username"
            maxlength="32"
            :placeholder="t('2-32 chars: letters, digits, . _ - @', '2-32 位字母、数字或 . _ - @')"
            class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border focus:outline-none text-sm font-mono"
            :class="usernameError ? 'border-red-500/60 focus:border-red-500' : 'border-fg/15 focus:border-brand-500'"
          >
          <p v-if="usernameError" class="text-[11px] text-red-500 mt-1">
            {{ usernameError }}
          </p>
        </div>

        <!-- New Password -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-medium text-fg-dimmed mb-1">
              {{ t('New Password (leave empty to keep current)', '新密码（留空则保持原密码不变）') }}
            </label>
            <div class="relative">
              <input
                v-model="newPassword"
                :type="showNewPwd ? 'text' : 'password'"
                autocomplete="new-password"
                maxlength="128"
                :placeholder="t('Min 6 characters, optional', '至少 6 位，留空不修改')"
                class="w-full pl-3.5 pr-10 py-2 rounded-xl bg-fg/5 border focus:outline-none text-sm"
                :class="passwordError ? 'border-red-500/60 focus:border-red-500' : 'border-fg/15 focus:border-brand-500'"
              >
              <button
                type="button"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-fg-dimmed hover:text-fg"
                :title="showNewPwd ? t('Hide password', '隐藏密码') : t('Show password', '显示密码')"
                @click="showNewPwd = !showNewPwd"
              >
                <Icon :name="showNewPwd ? 'mdi:eye-off-outline' : 'mdi:eye-outline'" class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-fg-dimmed mb-1">
              {{ t('Confirm New Password', '确认新密码') }}
            </label>
            <input
              v-model="confirmPassword"
              :type="showNewPwd ? 'text' : 'password'"
              autocomplete="new-password"
              maxlength="128"
              :disabled="!newPassword"
              :placeholder="t('Re-enter new password', '再次输入新密码')"
              class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border focus:outline-none text-sm disabled:opacity-40"
              :class="confirmError ? 'border-red-500/60 focus:border-red-500' : 'border-fg/15 focus:border-brand-500'"
            >
          </div>
        </div>

        <p v-if="passwordError" class="text-[11px] text-red-500">
          {{ passwordError }}
        </p>
        <p v-else-if="confirmError" class="text-[11px] text-red-500">
          {{ confirmError }}
        </p>

        <div v-if="submitError" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
          {{ submitError }}
        </div>
      </div>

      <div class="pt-2 flex items-center justify-between gap-3">
        <span class="text-[11px] text-fg-dimmed">
          {{ t('Saved immediately without affecting unsaved service drafts.', '此项修改独立保存并立即生效，不影响尚未保存的卡片草稿。') }}
        </span>
        <button
          type="submit"
          :disabled="submitting || !canSubmit"
          class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-40 flex items-center gap-1.5 flex-shrink-0"
        >
          <Icon :name="submitting ? 'mdi:loading' : 'mdi:shield-check-outline'" class="w-4 h-4" :class="{ 'animate-spin': submitting }" />
          <span>{{ submitting ? t('Saving...', '保存中...') : t('Save Credentials', '保存账号与密码') }}</span>
        </button>
      </div>
    </form>

    <!-- Recovery Tip -->
    <details class="p-5 rounded-2xl border border-fg/10 text-xs text-fg-dimmed">
      <summary class="text-sm font-semibold text-fg cursor-pointer select-none">
        {{ t('How to reset forgotten credentials', '忘记账号或密码时的重置方式') }}
      </summary>
      <div class="pt-3 space-y-2 leading-relaxed">
        <p>
          {{ t('Updated credentials are stored as salted scrypt hashes in', '后台修改后的账号与密码哈希保存在挂载数据目录的') }}
          <code class="font-mono text-fg">admin-auth.json</code>
          {{ t('inside your mounted data directory (never inside config.yml).', '中（不会写入 config.yml）。') }}
        </p>
        <p>
          {{ t('To reset, simply delete', '如不慎忘记，只需在宿主机删除该文件（例如') }}
          <code class="font-mono text-fg">rm ./data/admin-auth.json</code>
          {{ t('on the host — Mafl immediately falls back to MAFL_ADMIN_USERNAME (default admin) and MAFL_ADMIN_PASSWORD without restarting.', '），系统会立刻回退为环境变量 MAFL_ADMIN_USERNAME（默认 admin）与 MAFL_ADMIN_PASSWORD，无需重启容器。') }}
        </p>
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  currentUsername: string
  credentialSource: 'file' | 'env'
  updatedAt: number
}>()

const emit = defineEmits<{
  updated: [payload: { username: string, credentialSource: 'file' | 'env', updatedAt: number }]
}>()

const { t, isZh } = useAdminI18n()

const USERNAME_REGEX = /^[a-zA-Z0-9._@-]{2,32}$/

const currentPassword = ref('')
const newUsername = ref(props.currentUsername || 'admin')
const newPassword = ref('')
const confirmPassword = ref('')

const showCurrentPwd = ref(false)
const showNewPwd = ref(false)
const submitting = ref(false)
const submitError = ref('')

watch(() => props.currentUsername, (val) => {
  if (val) {
    newUsername.value = val
  }
})

const usernameError = computed(() => {
  const trimmed = newUsername.value.trim()
  if (!trimmed) {
    return t('Username is required', '账号不能为空')
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return t('Username must be 2-32 chars (letters, digits, . _ - @)', '账号需为 2-32 位字母、数字或 . _ - @')
  }
  return ''
})

const passwordError = computed(() => {
  if (!newPassword.value) {
    return ''
  }
  if (newPassword.value.length < 6) {
    return t('New password must be at least 6 characters', '新密码长度至少为 6 位')
  }
  return ''
})

const confirmError = computed(() => {
  if (!newPassword.value) {
    return ''
  }
  if (confirmPassword.value !== newPassword.value) {
    return t('Passwords do not match', '两次输入的新密码不一致')
  }
  return ''
})

const hasChanges = computed(() =>
  newUsername.value.trim() !== props.currentUsername || newPassword.value.length > 0,
)

const canSubmit = computed(() =>
  Boolean(currentPassword.value)
  && !usernameError.value
  && !passwordError.value
  && !confirmError.value
  && hasChanges.value,
)

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString(isZh.value ? 'zh-CN' : 'en-US', { hour12: false })
  } catch {
    return ''
  }
}

async function handleSubmit() {
  if (!canSubmit.value) {
    return
  }
  submitting.value = true
  submitError.value = ''
  try {
    const res = await $fetch<{
      ok: boolean
      username: string
      credentialSource: 'file' | 'env'
      updatedAt: number
    }>('/api/admin/auth/credentials', {
      method: 'PUT',
      body: {
        currentPassword: currentPassword.value,
        newUsername: newUsername.value.trim(),
        newPassword: newPassword.value || undefined,
      },
    })
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    emit('updated', {
      username: res.username,
      credentialSource: res.credentialSource,
      updatedAt: res.updatedAt,
    })
  } catch (err: any) {
    submitError.value = err?.data?.statusMessage || t('Update failed. Please check your current password.', '修改失败，请检查当前密码')
  } finally {
    submitting.value = false
  }
}
</script>
