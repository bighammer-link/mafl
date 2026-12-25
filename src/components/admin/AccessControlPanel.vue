<template>
  <div class="max-w-3xl space-y-5">
    <!-- Env Bypass Warning -->
    <div
      v-if="status?.envBypassed"
      class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-sm flex items-start gap-3"
    >
      <Icon name="mdi:alert-outline" class="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div>
        <p class="font-semibold">
          {{ t('Emergency Bypass Active (MAFL_ACCESS_CONTROL_BYPASS=true)', '当前处于紧急绕过模式 (MAFL_ACCESS_CONTROL_BYPASS=true)') }}
        </p>
        <p class="text-xs opacity-90 mt-0.5">
          {{ t('All IP allowlist checks are temporarily bypassed. Remove this environment variable and restart the container after recovery.', '所有 IP 白名单拦截已临时停用。完成紧急调整后请移除该环境变量并重启容器。') }}
        </p>
      </div>
    </div>

    <!-- Current Client IP Status Card -->
    <div class="p-5 rounded-2xl border border-fg/10 bg-fg/[0.02] flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="text-xs text-fg-dimmed flex items-center gap-2">
          <span>{{ t('Your Current Client IP', '你当前的访问 IP') }}</span>
          <span
            v-if="status?.viaProxy"
            class="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-700 dark:text-brand-300 text-[11px] font-medium"
          >
            {{ t('Via Proxy', '经反代') }} ({{ status.headerSource }})
          </span>
          <span
            v-else-if="status?.isLoopback"
            class="px-2 py-0.5 rounded-full bg-fg/10 text-fg-dimmed text-[11px]"
          >
            {{ t('Loopback (always allowed)', '本机回环（始终放行）') }}
          </span>
          <span
            v-else-if="status?.clientIp"
            class="px-2 py-0.5 rounded-full bg-fg/10 text-fg-dimmed text-[11px]"
          >
            {{ t('Direct', '直连') }}
          </span>
        </div>
        <div class="text-lg font-mono font-semibold flex items-center gap-2">
          <span>{{ status?.clientIp || (loadingStatus ? t('Detecting...', '检测中...') : t('Unknown', '未知')) }}</span>
          <span
            v-if="status && !status.isLoopback && currentIpExactMatched"
            class="text-xs font-sans font-medium px-2 py-0.5 rounded-full bg-green-500/15 text-green-600 dark:text-green-400"
          >
            {{ t('Allowlisted', '已在白名单中') }}
          </span>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          v-if="status?.clientIp && !status.isLoopback && !currentIpExactMatched"
          type="button"
          class="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium flex items-center gap-1.5"
          @click="addCurrentIp"
        >
          <Icon name="mdi:plus-circle-outline" class="w-4 h-4" />
          <span>{{ t('Add Current IP', '将当前 IP 加入白名单') }}</span>
        </button>
        <button
          type="button"
          :disabled="loadingStatus"
          class="px-3 py-2 rounded-xl border border-fg/15 hover:bg-fg/5 text-xs text-fg-dimmed hover:text-fg flex items-center gap-1.5 disabled:opacity-40"
          @click="fetchStatus(true)"
        >
          <Icon name="mdi:refresh" class="w-4 h-4" :class="{ 'animate-spin': loadingStatus }" />
          <span>{{ t('Refresh IP / DDNS', '刷新 IP / DDNS') }}</span>
        </button>
      </div>
    </div>

    <!-- Master Switch & Strategy -->
    <div class="p-5 rounded-2xl border border-fg/10 space-y-5">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-semibold flex items-center gap-2">
            <span>{{ t('Enable IP Allowlist', '启用 IP 白名单') }}</span>
            <span
              class="text-xs px-2 py-0.5 rounded-full font-medium"
              :class="modelValue.enabled
                ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                : 'bg-fg/10 text-fg-dimmed'"
            >
              {{ modelValue.enabled ? t('Active', '已开启') : t('Disabled', '未开启') }}
            </span>
          </h2>
          <p class="text-xs text-fg-dimmed mt-0.5">
            {{ t('Only allowlisted IPs, CIDR ranges, or DDNS hostnames can access the homepage and admin panel (127.0.0.1 is always permitted).', '开启后，仅白名单内的 IP / 网段 / DDNS 域名可访问首页与后台，其余来源直接拦截（127.0.0.1 本机始终放行）。') }}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          :aria-checked="modelValue.enabled"
          class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none"
          :class="modelValue.enabled ? 'bg-brand-600' : 'bg-fg/20'"
          @click="toggleEnabled"
        >
          <span
            class="inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform"
            :class="modelValue.enabled ? 'translate-x-6' : 'translate-x-1'"
          />
        </button>
      </div>

      <!-- Self-Lockout Warning -->
      <div
        v-if="showLockoutWarning"
        class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-start gap-2 flex-1 min-w-[200px]">
          <Icon name="mdi:shield-alert-outline" class="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>
            {{ t('Warning: Your current IP', '注意：当前访问 IP') }}
            <strong class="font-mono">{{ status?.clientIp }}</strong>
            {{ t('is not explicitly listed in enabled rules (saving will be blocked by self-lockout protection unless covered by CIDR/DDNS).', '尚未出现在启用的白名单条目中（如果未通过网段或 DDNS 覆盖，保存时将被防自锁机制拦截）。') }}
          </span>
        </div>
        <button
          type="button"
          class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium flex-shrink-0"
          @click="addCurrentIp"
        >
          {{ t('Add My IP', '一键加入当前 IP') }}
        </button>
      </div>

      <!-- Block Action -->
      <div class="space-y-2 pt-2 border-t border-fg/10">
        <label class="block text-xs font-medium text-fg-dimmed">{{ t('Action for Blocked Requests', '非白名单访问时的拦截方式') }}</label>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            v-for="opt in actionOptions"
            :key="opt.value"
            type="button"
            class="p-3 rounded-xl border text-left transition-all"
            :class="modelValue.action === opt.value
              ? 'border-brand-500 bg-brand-500/10'
              : 'border-fg/10 hover:border-fg/25 bg-fg/[0.01]'"
            @click="setAction(opt.value)"
          >
            <div class="text-sm font-medium flex items-center justify-between">
              <span>{{ opt.label }}</span>
              <Icon
                v-if="modelValue.action === opt.value"
                name="mdi:check-circle"
                class="w-4 h-4 text-brand-600"
              />
            </div>
            <p class="text-[11px] text-fg-dimmed mt-1 leading-relaxed">
              {{ opt.desc }}
            </p>
          </button>
        </div>
      </div>

      <!-- Trust Proxy & Blocked Logs Toggle -->
      <div class="pt-2 border-t border-fg/10 space-y-3">
        <label class="flex items-start gap-2.5 text-sm cursor-pointer select-none">
          <input
            :checked="modelValue.trustProxy"
            type="checkbox"
            class="mt-0.5 rounded accent-brand-600"
            @change="setTrustProxy(($event.target as HTMLInputElement).checked)"
          >
          <div>
            <span class="font-medium">{{ t('Trust Reverse Proxy Headers (Nginx / Cloudflare)', '信任反向代理头（Nginx / Cloudflare）') }}</span>
            <p class="text-xs text-fg-dimmed mt-0.5">
              {{ t('Only trusts X-Real-IP / CF-Connecting-IP / X-Forwarded-For when the socket peer is loopback or a private network, preventing header spoofing.', '仅当底层连接来自本机或 Docker 内网时，才读取 X-Real-IP / CF-Connecting-IP / X-Forwarded-For，防止公网直连伪造请求头绕过。') }}
            </p>
          </div>
        </label>

        <label class="flex items-start gap-2.5 text-sm cursor-pointer select-none">
          <input
            :checked="modelValue.recordBlocked"
            type="checkbox"
            class="mt-0.5 rounded accent-brand-600"
            @change="setRecordBlocked(($event.target as HTMLInputElement).checked)"
          >
          <div>
            <span class="font-medium">{{ t('Record Recent Blocked Requests (off by default, in-memory)', '记录最近拦截日志（默认关闭，仅内存保存）') }}</span>
            <p class="text-xs text-fg-dimmed mt-0.5">
              {{ t('Keeps up to 50 most recent blocked IPs in memory (aggregated hit count, zero disk writes) for inspection or one-click allowlisting.', '开启后，自动在内存中保留最近 50 个被拦截的陌生 IP（按 IP 合并计数，不写磁盘），方便排查扫描或一键放行新网络 IP。') }}
            </p>
          </div>
        </label>
      </div>
    </div>

    <!-- Allowlist Entries -->
    <div class="p-5 rounded-2xl border border-fg/10 space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-semibold">
            {{ t('Allowed IPs / CIDR / DDNS', '允许访问的 IP / 网段 / DDNS') }} ({{ modelValue.allowlist.length }})
          </h2>
          <p class="text-xs text-fg-dimmed mt-0.5">
            {{ t('Supports IPv4/IPv6, CIDR subnets (e.g. 192.168.1.0/24), and DDNS domains (refreshed every 5 min with stale fallback).', '支持单个 IPv4/IPv6、CIDR 网段（如 10.144.144.0/24）以及动态域名（每 5 分钟自动刷新解析，失败时保留上次 IP）。') }}
          </p>
        </div>
      </div>

      <!-- Add Form -->
      <div class="flex flex-wrap gap-2.5 items-start">
        <div class="flex-1 min-w-[200px]">
          <input
            v-model="newEntryValue"
            type="text"
            :placeholder="t('e.g. 203.0.113.10, 192.168.1.0/24, or home.ddns.com', '例如 203.0.113.10 或 10.0.0.0/24 或 home.ddns.com')"
            class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border focus:outline-none text-sm font-mono"
            :class="newEntryError ? 'border-red-500/60 focus:border-red-500' : 'border-fg/15 focus:border-brand-500'"
            @keyup.enter="addEntry"
          >
          <p v-if="newEntryError" class="text-[11px] text-red-500 mt-1 px-1">
            {{ newEntryError }}
          </p>
        </div>
        <div class="w-full sm:w-44">
          <input
            v-model="newEntryNote"
            type="text"
            maxlength="120"
            :placeholder="t('Note (e.g. Home LAN)', '备注（如 家里宽带）')"
            class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
            @keyup.enter="addEntry"
          >
        </div>
        <button
          type="button"
          :disabled="!newEntryValue.trim()"
          class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-40 flex items-center gap-1"
          @click="addEntry"
        >
          <Icon name="mdi:plus" class="w-4 h-4" />
          <span>{{ t('Add', '添加') }}</span>
        </button>
      </div>

      <!-- Entry List -->
      <div v-if="modelValue.allowlist.length === 0" class="py-8 text-center rounded-xl border border-dashed border-fg/15 text-xs text-fg-dimmed">
        {{ t('No allowlist entries yet. Add your IP, CIDR range, or DDNS domain before enabling the switch.', '暂无白名单条目。请先添加允许访问的 IP、网段或 DDNS 域名，再开启总开关。') }}
      </div>

      <div v-else class="space-y-2">
        <div
          v-for="(entry, idx) in modelValue.allowlist"
          :key="`${entry.value}-${idx}`"
          class="p-3 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-3"
          :class="entry.enabled === false
            ? 'border-dashed border-fg/15 bg-fg/[0.01] opacity-60'
            : 'border-fg/10 bg-fg/[0.02]'"
        >
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-md"
                :class="kindBadgeClass(classifyValue(entry.value))"
              >
                {{ kindLabel(classifyValue(entry.value)) }}
              </span>
              <span class="font-mono text-sm font-medium break-all">{{ entry.value }}</span>
              <span
                v-if="status?.clientIp && entry.value.trim() === status.clientIp"
                class="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-500/15 text-brand-700 dark:text-brand-300"
              >
                {{ t('Current IP', '当前 IP') }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <input
                :value="entry.note || ''"
                type="text"
                maxlength="120"
                :placeholder="t('Click to add note...', '点击添加备注...')"
                class="text-xs text-fg-dimmed bg-transparent border-b border-transparent hover:border-fg/15 focus:border-brand-500 focus:text-fg focus:outline-none py-0.5 w-48 max-w-full"
                @input="updateNote(idx, ($event.target as HTMLInputElement).value)"
              >

              <!-- DDNS resolved info -->
              <template v-if="classifyValue(entry.value) === 'domain'">
                <span
                  v-if="findResolvedDomain(entry.value)?.ips.length"
                  class="text-[11px] font-mono text-green-600 dark:text-green-400"
                >
                  → {{ findResolvedDomain(entry.value)?.ips.join(', ') }}
                </span>
                <span
                  v-else-if="findResolvedDomain(entry.value)?.error"
                  class="text-[11px] text-amber-600 dark:text-amber-400"
                >
                  {{ t('DNS error:', '解析失败：') }} {{ findResolvedDomain(entry.value)?.error }}
                </span>
                <span v-else class="text-[11px] text-fg-dimmed">
                  {{ t('Resolves automatically after saving', '保存后自动解析 DNS') }}
                </span>
              </template>
            </div>
          </div>

          <div class="flex items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              role="switch"
              :aria-checked="entry.enabled !== false"
              :title="entry.enabled === false ? t('Paused — click to enable', '已暂停，点击启用') : t('Enabled — click to pause', '已启用，点击暂停')"
              class="relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none"
              :class="entry.enabled === false ? 'bg-fg/20' : 'bg-brand-600'"
              @click="toggleEntry(idx)"
            >
              <span
                class="inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform"
                :class="entry.enabled === false ? 'translate-x-1' : 'translate-x-[18px]'"
              />
            </button>
            <button
              type="button"
              :title="t('Delete entry', '删除条目')"
              class="p-1.5 rounded-lg hover:bg-red-500/15 hover:text-red-500 text-fg-dimmed transition-colors"
              @click="removeEntry(idx)"
            >
              <Icon name="mdi:trash-can-outline" class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Blocked Access Logs -->
    <div
      v-if="modelValue.recordBlocked || (status?.blockedLogs?.length || 0) > 0"
      class="p-5 rounded-2xl border border-fg/10 space-y-4"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-semibold flex items-center gap-2">
            <span>{{ t('Recent Blocked Requests', '最近拦截记录') }}</span>
            <span class="text-xs font-normal text-fg-dimmed">({{ status?.blockedLogs?.length || 0 }} / 50)</span>
          </h2>
          <p class="text-xs text-fg-dimmed mt-0.5">
            {{ t('Repeated hits from the same IP are aggregated. Click "Allow IP" to add it to the allowlist above (remember to save).', '同一 IP 连续触发会自动合并计数；点击「一键放行」将其加入上方白名单（记得点击右上角「保存配置」生效）。') }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="loadingStatus"
            class="px-2.5 py-1.5 rounded-xl border border-fg/15 hover:bg-fg/5 text-xs text-fg-dimmed hover:text-fg flex items-center gap-1 disabled:opacity-40"
            @click="fetchStatus(false)"
          >
            <Icon name="mdi:refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': loadingStatus }" />
            <span>{{ t('Refresh', '刷新') }}</span>
          </button>
          <button
            v-if="(status?.blockedLogs?.length || 0) > 0"
            type="button"
            :disabled="clearingLogs"
            class="px-2.5 py-1.5 rounded-xl border border-fg/15 hover:border-red-500/40 hover:text-red-500 text-xs text-fg-dimmed flex items-center gap-1 disabled:opacity-40"
            @click="clearBlockedLogs"
          >
            <Icon name="mdi:broom" class="w-3.5 h-3.5" />
            <span>{{ t('Clear', '清空') }}</span>
          </button>
        </div>
      </div>

      <div
        v-if="!status?.blockedLogs?.length"
        class="py-6 text-center rounded-xl border border-dashed border-fg/15 text-xs text-fg-dimmed"
      >
        {{ status?.recordBlocked
          ? t('No blocked requests recorded yet', '暂无被拦截的记录')
          : t('Save configuration to start recording blocked requests', '已勾选记录开关，点击右上角「保存配置」后开始记录被拦截的访问') }}
      </div>

      <div v-else class="space-y-2 max-h-80 overflow-y-auto pr-0.5">
        <div
          v-for="log in status.blockedLogs"
          :key="log.ip"
          class="p-3 rounded-xl border border-fg/10 bg-fg/[0.02] flex flex-wrap items-center justify-between gap-3"
        >
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-sm font-semibold">{{ log.ip }}</span>
              <span class="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-500">
                {{ t('Blocked', '拦截') }} ×{{ log.hits }}
              </span>
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-fg/10 text-fg-dimmed">
                {{ log.method }} {{ log.lastPath }}
              </span>
            </div>
            <div class="text-[11px] text-fg-dimmed flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span>{{ t('Last seen:', '最近：') }} {{ formatLogTime(log.lastSeen) }}</span>
              <span v-if="log.userAgent" class="truncate max-w-xs" :title="log.userAgent">{{ log.userAgent }}</span>
            </div>
          </div>

          <div class="flex-shrink-0">
            <span
              v-if="isIpInAllowlist(log.ip)"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-green-500/15 text-green-600 dark:text-green-400 text-xs font-medium"
            >
              <Icon name="mdi:check" class="w-3.5 h-3.5" />
              <span>{{ t('Allowlisted', '已在白名单') }}</span>
            </span>
            <button
              v-else
              type="button"
              class="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium flex items-center gap-1"
              @click="allowBlockedIp(log.ip)"
            >
              <Icon name="mdi:shield-plus-outline" class="w-3.5 h-3.5" />
              <span>{{ t('Allow IP', '一键放行') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Recovery & Nginx Tips -->
    <details class="p-5 rounded-2xl border border-fg/10 text-xs text-fg-dimmed space-y-3">
      <summary class="text-sm font-semibold text-fg cursor-pointer select-none">
        {{ t('Emergency Unlock & Nginx 444 Silent Drop Setup', '应急解锁方法 & Nginx 444 静默断连配合说明') }}
      </summary>
      <div class="pt-3 space-y-3 leading-relaxed">
        <div>
          <p class="font-medium text-fg mb-1">
            {{ t('1. Two ways to recover if you lock yourself out after an IP change:', '1. 换 IP 后不慎被拦截时的两种快速解锁方式：') }}
          </p>
          <ul class="list-disc pl-5 space-y-1">
            <li>{{ t('Edit config.yml on the host and set accessControl.enabled: false (auto hot-reloads without restarting).', 'SSH 登录服务器，把挂载目录中 config.yml 的 accessControl.enabled 改为 false（保存后自动热重载，无需重启容器）。') }}</li>
            <li>{{ t('Or restart the container with environment variable MAFL_ACCESS_CONTROL_BYPASS=true.', '或在容器启动环境中临时加入 MAFL_ACCESS_CONTROL_BYPASS=true 重启容器即可全局放行。') }}</li>
          </ul>
        </div>
        <div>
          <p class="font-medium text-fg mb-1">
            {{ t('2. Nginx reverse proxy snippet for true silent drop (444):', '2. Nginx 反代配合实现「完全静默断连（444）」：') }}
          </p>
          <p class="mb-1.5">
            {{ t('Forward X-Real-IP $remote_addr and map Mafl\'s 444 status to Nginx\'s native return 444:', '在 Nginx 的 location / 中确保透传 X-Real-IP $remote_addr; 并加入以下 3 行，即可将 Mafl 返回的 444 映射为 Nginx 原生断连：') }}
          </p>
          <pre class="p-3 rounded-xl bg-fg/5 border border-fg/10 font-mono text-[11px] text-fg overflow-x-auto">proxy_intercept_errors on;
error_page 444 = @mafl_drop;
# In the same server block:
location @mafl_drop { return 444; }</pre>
        </div>
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import type { AccessControlAction, AccessControlConfig } from '~/types/config'
import type { AccessControlResolvedDomain, AccessControlStatus } from '~/types/admin'

const props = defineProps<{
  modelValue: AccessControlConfig
}>()

const emit = defineEmits<{
  dirty: []
}>()

const { t, isZh } = useAdminI18n()

const status = ref<AccessControlStatus | null>(null)
const loadingStatus = ref(false)
const clearingLogs = ref(false)
const newEntryValue = ref('')
const newEntryNote = ref('')
const newEntryError = ref('')

const actionOptions = computed<Array<{ value: AccessControlAction, label: string, desc: string }>>(() => [
  { value: 'drop', label: t('Silent Drop (Recommended)', '静默断连 (推荐)'), desc: t('Closes TCP socket directly or returns 444 for Nginx native drop', '直连直接切断连接；经 Nginx 反代时返回 444 触发断连，外人完全打不开') },
  { value: '403', label: '403 Forbidden', desc: t('Returns standard HTTP 403 Forbidden', '返回标准 403 拒绝访问状态码') },
  { value: '404', label: '404 Not Found', desc: t('Disguises the site as HTTP 404 Not Found', '返回 404，伪装成页面不存在') },
])

const IPV4_REGEX = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/
const IPV6_REGEX = /^[0-9a-fA-F:]+$/
const DOMAIN_REGEX = /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/

function isSimpleIpv6(val: string): boolean {
  return val.includes(':') && IPV6_REGEX.test(val) && !val.includes(':::')
}

function classifyValue(raw: string): 'ip' | 'cidr' | 'domain' | 'invalid' {
  const val = raw.trim()
  if (!val) {
    return 'invalid'
  }
  if (val.includes('/')) {
    const parts = val.split('/')
    if (parts.length !== 2) {
      return 'invalid'
    }
    const [ip, prefixStr] = parts
    if (!/^\d+$/.test(prefixStr)) {
      return 'invalid'
    }
    const prefix = Number(prefixStr)
    if (IPV4_REGEX.test(ip) && prefix >= 0 && prefix <= 32) {
      return 'cidr'
    }
    if (isSimpleIpv6(ip) && prefix >= 0 && prefix <= 128) {
      return 'cidr'
    }
    return 'invalid'
  }
  if (IPV4_REGEX.test(val) || isSimpleIpv6(val)) {
    return 'ip'
  }
  if (DOMAIN_REGEX.test(val)) {
    return 'domain'
  }
  return 'invalid'
}

function kindLabel(kind: string): string {
  if (kind === 'ip') {
    return 'IP'
  }
  if (kind === 'cidr') {
    return t('CIDR', '网段')
  }
  if (kind === 'domain') {
    return 'DDNS'
  }
  return t('Invalid', '无效')
}

function kindBadgeClass(kind: string): string {
  if (kind === 'ip') {
    return 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
  }
  if (kind === 'cidr') {
    return 'bg-purple-500/15 text-purple-600 dark:text-purple-400'
  }
  if (kind === 'domain') {
    return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
  }
  return 'bg-red-500/15 text-red-500'
}

function findResolvedDomain(domain: string): AccessControlResolvedDomain | undefined {
  const target = domain.trim().toLowerCase()
  return status.value?.resolvedDomains.find((d) => d.domain === target)
}

const currentIpExactMatched = computed(() => {
  const ip = status.value?.clientIp
  if (!ip) {
    return false
  }
  for (const entry of props.modelValue.allowlist) {
    if (entry.enabled === false) {
      continue
    }
    const val = entry.value.trim()
    if (val === ip || val === `${ip}/32` || val === `${ip}/128`) {
      return true
    }
    if (classifyValue(val) === 'domain') {
      const resolved = findResolvedDomain(val)
      if (resolved?.ips.includes(ip)) {
        return true
      }
    }
  }
  return false
})

const hasEnabledCidr = computed(() =>
  props.modelValue.allowlist.some((e) => e.enabled !== false && classifyValue(e.value) === 'cidr'),
)

const showLockoutWarning = computed(() => {
  if (!props.modelValue.enabled || !status.value?.clientIp || status.value.isLoopback) {
    return false
  }
  if (currentIpExactMatched.value) {
    return false
  }
  return !hasEnabledCidr.value || !status.value.currentAllowed
})

async function fetchStatus(refresh = false) {
  loadingStatus.value = true
  try {
    status.value = await $fetch<AccessControlStatus>('/api/admin/access-control/status', {
      query: refresh ? { refresh: '1' } : undefined,
    })
  } catch {
    // ignore transient status errors
  } finally {
    loadingStatus.value = false
  }
}

function toggleEnabled() {
  props.modelValue.enabled = !props.modelValue.enabled
  emit('dirty')
}

function setAction(action: AccessControlAction) {
  if (props.modelValue.action === action) {
    return
  }
  props.modelValue.action = action
  emit('dirty')
}

function setTrustProxy(val: boolean) {
  props.modelValue.trustProxy = val
  emit('dirty')
}

function setRecordBlocked(val: boolean) {
  props.modelValue.recordBlocked = val
  emit('dirty')
}

function isIpInAllowlist(ip: string): boolean {
  return props.modelValue.allowlist.some((e) => {
    if (e.enabled === false) {
      return false
    }
    const v = e.value.trim()
    return v === ip || v === `${ip}/32` || v === `${ip}/128`
  })
}

function allowBlockedIp(ip: string) {
  const existing = props.modelValue.allowlist.find((e) => e.value.trim() === ip)
  if (existing) {
    if (existing.enabled === false) {
      delete existing.enabled
      emit('dirty')
    }
    return
  }
  props.modelValue.allowlist.push({
    value: ip,
    note: t('Allowed from blocked log', '从拦截记录放行'),
  })
  emit('dirty')
}

async function clearBlockedLogs() {
  clearingLogs.value = true
  try {
    await $fetch('/api/admin/access-control/blocked', { method: 'DELETE' })
    await fetchStatus(false)
  } catch {
    // ignore transient error
  } finally {
    clearingLogs.value = false
  }
}

function formatLogTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString(isZh.value ? 'zh-CN' : 'en-US', { hour12: false })
  } catch {
    return ''
  }
}

function addCurrentIp() {
  const ip = status.value?.clientIp
  if (!ip) {
    return
  }
  const existing = props.modelValue.allowlist.find((e) => e.value.trim() === ip)
  if (existing) {
    if (existing.enabled === false) {
      delete existing.enabled
      emit('dirty')
    }
    return
  }
  props.modelValue.allowlist.push({
    value: ip,
    note: t('Current IP', '当前访问 IP'),
  })
  emit('dirty')
}

function addEntry() {
  newEntryError.value = ''
  const val = newEntryValue.value.trim()
  if (!val) {
    return
  }
  const kind = classifyValue(val)
  if (kind === 'invalid') {
    newEntryError.value = t('Invalid format: enter a valid IPv4/IPv6, CIDR (e.g. 192.168.1.0/24), or domain', '格式无效：请输入合法的 IPv4/IPv6、CIDR 网段（如 10.0.0.0/24）或域名')
    return
  }
  if (props.modelValue.allowlist.some((e) => e.value.trim().toLowerCase() === val.toLowerCase())) {
    newEntryError.value = t(`Entry "${val}" already exists`, `条目「${val}」已存在`)
    return
  }

  const entry: { value: string, note?: string } = { value: val }
  if (newEntryNote.value.trim()) {
    entry.note = newEntryNote.value.trim()
  }
  props.modelValue.allowlist.push(entry)
  newEntryValue.value = ''
  newEntryNote.value = ''
  emit('dirty')
}

function updateNote(idx: number, note: string) {
  const trimmed = note.trim()
  if (trimmed) {
    props.modelValue.allowlist[idx].note = trimmed
  } else {
    delete props.modelValue.allowlist[idx].note
  }
  emit('dirty')
}

function toggleEntry(idx: number) {
  const entry = props.modelValue.allowlist[idx]
  if (entry.enabled === false) {
    delete entry.enabled
  } else {
    entry.enabled = false
  }
  emit('dirty')
}

function removeEntry(idx: number) {
  props.modelValue.allowlist.splice(idx, 1)
  emit('dirty')
}

watch(newEntryValue, () => {
  if (newEntryError.value) {
    newEntryError.value = ''
  }
})

onMounted(() => {
  fetchStatus(false)
})

defineExpose({
  refreshStatus: () => fetchStatus(true),
})
</script>
