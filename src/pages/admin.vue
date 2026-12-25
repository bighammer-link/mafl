<template>
  <div class="py-8 max-w-6xl mx-auto">
    <!-- Loading Auth Status -->
    <div v-if="authLoading" class="py-24 text-center text-fg-dimmed">
      <Icon name="mdi:loading" class="w-8 h-8 animate-spin mx-auto mb-3" />
      <p class="text-sm">
        {{ t('Checking admin panel status...', '正在检查后台状态...') }}
      </p>
    </div>

    <!-- Admin Disabled -->
    <div v-else-if="!authEnabled" class="max-w-lg mx-auto my-16 p-8 rounded-2xl border border-fg/15 bg-fg/[0.02] space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Icon name="mdi:shield-lock-outline" class="w-6 h-6" />
          </div>
          <div>
            <h1 class="text-xl font-semibold">
              {{ t('Admin Panel Disabled', '后台管理未启用') }}
            </h1>
            <p class="text-xs text-fg-dimmed">
              {{ t('Set an admin password to enable /admin', '为了安全，需要配置管理员密码后才开放 /admin') }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="px-2.5 py-1.5 rounded-xl border border-fg/15 hover:bg-fg/5 text-xs text-fg-dimmed hover:text-fg flex items-center gap-1"
          @click="toggleAdminLang"
        >
          <Icon name="mdi:translate" class="w-3.5 h-3.5" />
          <span>{{ isZh ? 'EN' : '中文' }}</span>
        </button>
      </div>

      <p class="text-sm text-fg-dimmed leading-relaxed">
        {{ t('Please set the environment variable', '请在 Docker Compose 或启动环境中设置环境变量') }}
        <code class="px-1.5 py-0.5 rounded bg-fg/10 text-fg font-mono text-xs">MAFL_ADMIN_PASSWORD</code>
        {{ t('and restart the container:', '并重启容器：') }}
      </p>

      <pre class="p-3.5 rounded-xl bg-fg/5 border border-fg/10 text-xs font-mono overflow-x-auto">environment:
  - MAFL_ADMIN_PASSWORD=your-strong-password</pre>

      <div class="pt-2">
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
        >
          <Icon name="mdi:arrow-left" class="w-4 h-4" />
          <span>{{ t('Back to Home', '返回首页') }}</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Login Card -->
    <div v-else-if="!authenticated" class="max-w-md mx-auto my-20 p-8 rounded-2xl border border-fg/15 bg-fg/[0.02] space-y-5 shadow-sm">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-2xl bg-brand-600/15 text-brand-600 flex items-center justify-center">
            <Icon name="mdi:cog-outline" class="w-6 h-6" />
          </div>
          <div>
            <h1 class="text-xl font-semibold">
              {{ t('Mafl Admin', 'Mafl 后台管理') }}
            </h1>
            <p class="text-xs text-fg-dimmed">
              {{ t('Sign in to manage services and settings', '请输入管理员账号与密码以管理服务和配置') }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="px-2.5 py-1.5 rounded-xl border border-fg/15 hover:bg-fg/5 text-xs text-fg-dimmed hover:text-fg flex items-center gap-1"
          :title="t('Switch Language', '切换语言')"
          @click="toggleAdminLang"
        >
          <Icon name="mdi:translate" class="w-3.5 h-3.5" />
          <span>{{ isZh ? 'EN' : '中文' }}</span>
        </button>
      </div>

      <form class="space-y-4" @submit.prevent="handleLogin">
        <div>
          <label class="block text-xs font-medium text-fg-dimmed mb-1">{{ t('Username', '管理员账号') }}</label>
          <input
            v-model="loginUsername"
            type="text"
            autocomplete="username"
            :placeholder="t('Default: admin', '默认账号 admin')"
            class="w-full px-3.5 py-2.5 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
          >
        </div>

        <div>
          <label class="block text-xs font-medium text-fg-dimmed mb-1">{{ t('Password', '管理员密码') }}</label>
          <input
            v-model="loginPassword"
            type="password"
            autocomplete="current-password"
            :placeholder="t('Enter admin password', '输入管理员密码')"
            class="w-full px-3.5 py-2.5 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
          >
        </div>

        <div v-if="loginError" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
          {{ loginError }}
        </div>

        <button
          type="submit"
          :disabled="loginSubmitting || !loginUsername.trim() || !loginPassword"
          class="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Icon v-if="loginSubmitting" name="mdi:loading" class="w-4 h-4 animate-spin" />
          <span>{{ t('Sign In', '登录后台') }}</span>
        </button>
      </form>

      <div class="text-center">
        <NuxtLink to="/" class="text-xs text-fg-dimmed hover:text-fg">
          ← {{ t('Back to Home', '返回首页') }}
        </NuxtLink>
      </div>
    </div>

    <!-- Authenticated Admin Dashboard -->
    <div v-else-if="config" class="space-y-6">
      <!-- Top Bar -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-fg/10">
        <div class="flex items-center gap-3">
          <NuxtLink
            to="/"
            class="p-2 rounded-xl border border-fg/15 hover:bg-fg/5 text-fg-dimmed hover:text-fg transition-colors"
            :title="t('Back to Home', '返回首页')"
          >
            <Icon name="mdi:arrow-left" class="w-5 h-5" />
          </NuxtLink>
          <div>
            <h1 class="text-xl font-semibold flex items-center gap-2">
              <span>{{ t('Mafl Admin', 'Mafl 后台管理') }}</span>
              <span
                v-if="dirty"
                class="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium"
              >
                {{ t('Unsaved changes', '有未保存修改') }}
              </span>
            </h1>
            <p class="text-xs text-fg-dimmed">
              {{ t('Click "Save Config" (or Ctrl+S) to write config.yml and live-reload homepage', '修改后点击“保存配置”（或 Ctrl+S），自动写入 config.yml 并同步刷新首页') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 py-2 rounded-xl border border-fg/15 hover:bg-fg/5 text-xs text-fg-dimmed hover:text-fg flex items-center gap-1.5"
            :title="t('Switch Admin Language', '切换后台语言')"
            @click="toggleAdminLang"
          >
            <Icon name="mdi:translate" class="w-4 h-4" />
            <span>{{ isZh ? 'EN' : '中文' }}</span>
          </button>
          <span
            v-if="adminUsername"
            class="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-fg/5 border border-fg/10 text-xs text-fg-dimmed font-mono"
            :title="t('Signed-in account', '当前登录账号')"
          >
            <Icon name="mdi:account-outline" class="w-3.5 h-3.5" />
            <span>{{ adminUsername }}</span>
          </span>
          <button
            type="button"
            :disabled="saving || !dirty"
            class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-40 flex items-center gap-1.5 shadow-sm transition-all"
            @click="saveConfig"
          >
            <Icon :name="saving ? 'mdi:loading' : 'mdi:content-save-outline'" class="w-4 h-4" :class="{ 'animate-spin': saving }" />
            <span>{{ saving ? t('Saving...', '保存中...') : t('Save Config', '保存配置') }}</span>
          </button>
          <button
            type="button"
            class="px-3 py-2 rounded-xl border border-fg/15 hover:bg-fg/5 text-sm text-fg-dimmed hover:text-fg flex items-center gap-1.5"
            @click="handleLogout"
          >
            <Icon name="mdi:logout" class="w-4 h-4" />
            <span>{{ t('Logout', '退出') }}</span>
          </button>
        </div>
      </div>

      <!-- Toast Message -->
      <div
        v-if="toast"
        class="px-4 py-3 rounded-xl text-sm flex items-center justify-between border"
        :class="toast.type === 'error'
          ? 'bg-red-500/10 border-red-500/20 text-red-500'
          : 'bg-brand-500/10 border-brand-500/25 text-brand-700 dark:text-brand-300'"
      >
        <span>{{ toast.message }}</span>
        <button type="button" class="text-xs opacity-70 hover:opacity-100" @click="toast = null">
          {{ t('Close', '关闭') }}
        </button>
      </div>

      <!-- Navigation Tabs -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="tab in navTabs"
          :key="tab.id"
          type="button"
          class="px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors"
          :class="activeSection === tab.id
            ? 'bg-fg/10 text-fg font-semibold'
            : 'text-fg-dimmed hover:text-fg hover:bg-fg/5'"
          @click="activeSection = tab.id"
        >
          <Icon :name="tab.icon" class="w-4 h-4" />
          <span>{{ tab.label }}</span>
          <span
            v-if="tab.id === 'access' && config.accessControl?.enabled"
            class="w-2 h-2 rounded-full bg-green-500"
            :title="t('IP Allowlist Active', 'IP 白名单已开启')"
          />
        </button>
      </div>

      <!-- Section 1: Services & Groups -->
      <div v-if="activeSection === 'services'" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Left Sidebar: Groups -->
        <div class="lg:col-span-3 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-semibold text-fg-dimmed uppercase tracking-wide">
              {{ t('Groups', '分组列表') }}
            </h2>
            <button
              type="button"
              class="px-2.5 py-1 rounded-lg bg-brand-600/15 hover:bg-brand-600/25 text-brand-700 dark:text-brand-300 text-xs font-medium flex items-center gap-1"
              @click="addGroup"
            >
              <Icon name="mdi:plus" class="w-3.5 h-3.5" />
              <span>{{ t('New Group', '新增分组') }}</span>
            </button>
          </div>

          <div class="space-y-1.5">
            <button
              type="button"
              class="w-full px-3 py-2 rounded-xl text-left text-sm flex items-center justify-between transition-colors"
              :class="selectedGroupFilter === -1 ? 'bg-brand-600 text-white' : 'hover:bg-fg/5 text-fg'"
              @click="selectedGroupFilter = -1"
            >
              <span>{{ t('All Groups', '全部分组') }}</span>
              <span class="text-xs opacity-80">{{ totalServicesCount }}</span>
            </button>

            <div
              v-for="(group, gIdx) in config.services"
              :key="gIdx"
              class="group rounded-xl border transition-all"
              :class="[
                selectedGroupFilter === gIdx ? 'border-brand-500 bg-brand-500/10' : 'border-fg/10 hover:border-fg/20',
                dragOverGroup === gIdx ? 'ring-2 ring-brand-500 bg-brand-500/15' : '',
              ]"
              @dragover.prevent="dragOverGroup = gIdx"
              @dragleave="dragOverGroup = null"
              @drop.prevent="onDropToGroup(gIdx)"
            >
              <div class="flex items-center gap-1 p-2">
                <button
                  type="button"
                  class="flex-1 text-left text-sm truncate px-1.5 py-0.5 font-medium"
                  @click="selectedGroupFilter = gIdx"
                >
                  {{ group.title || t(`Untitled Group #${gIdx + 1}`, `未命名分组 #${gIdx + 1}`) }}
                </button>
                <span class="text-xs text-fg-dimmed px-1">{{ group.items.length }}</span>
                <div class="flex items-center opacity-70 group-hover:opacity-100">
                  <button
                    type="button"
                    :title="t('Move up', '上移分组')"
                    :disabled="gIdx === 0"
                    class="p-1 rounded hover:bg-fg/10 disabled:opacity-30"
                    @click="moveGroup(gIdx, -1)"
                  >
                    <Icon name="mdi:chevron-up" class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    :title="t('Move down', '下移分组')"
                    :disabled="gIdx === config.services.length - 1"
                    class="p-1 rounded hover:bg-fg/10 disabled:opacity-30"
                    @click="moveGroup(gIdx, 1)"
                  >
                    <Icon name="mdi:chevron-down" class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    :title="t('Rename group', '重命名分组')"
                    class="p-1 rounded hover:bg-fg/10"
                    @click="renameGroup(gIdx)"
                  >
                    <Icon name="mdi:pencil-outline" class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    :title="t('Delete group', '删除分组')"
                    class="p-1 rounded hover:bg-red-500/15 hover:text-red-500"
                    @click="deleteGroup(gIdx)"
                  >
                    <Icon name="mdi:trash-can-outline" class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <p class="text-[11px] text-fg-dimmed leading-relaxed px-1">
            {{ t('Tip: Drag service cards to reorder, drop onto a group on the left to move across groups, or drop between active/hidden sections.', '提示：拖拽服务卡片可在组内排序、拖到左侧分组跨组移动，或跨隐藏区自动切换状态。') }}
          </p>
        </div>

        <!-- Right Content: Service Cards -->
        <div class="lg:col-span-9 space-y-5">
          <div class="flex flex-wrap items-center gap-3">
            <div class="relative flex-1 min-w-[200px]">
              <Icon name="mdi:magnify" class="w-4 h-4 text-fg-dimmed absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                v-model="filterText"
                type="text"
                :placeholder="t('Filter services by title, description, or URL...', '筛选已有服务名称、描述或链接...')"
                class="w-full pl-9 pr-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
              >
            </div>
            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium flex items-center gap-1.5"
              @click="openCreateService(selectedGroupFilter >= 0 ? selectedGroupFilter : 0)"
            >
              <Icon name="mdi:plus" class="w-4 h-4" />
              <span>{{ t('Add Service', '新增服务') }}</span>
            </button>
          </div>

          <div v-if="config.services.length === 0" class="py-16 text-center rounded-2xl border border-dashed border-fg/15 text-fg-dimmed space-y-3">
            <p class="text-sm">
              {{ t('No groups or services yet', '当前还没有任何分组和服务') }}
            </p>
            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm"
              @click="openCreateService(0)"
            >
              {{ t('Add First Service', '添加第一个服务') }}
            </button>
          </div>

          <div v-else class="space-y-6">
            <div
              v-for="groupEntry in visibleGroups"
              :key="groupEntry.groupIndex"
              class="space-y-3"
            >
              <div class="flex items-center justify-between px-1">
                <h3 class="text-base font-semibold flex items-center gap-2">
                  <span>{{ groupEntry.group.title || t(`Untitled Group #${groupEntry.groupIndex + 1}`, `未命名分组 #${groupEntry.groupIndex + 1}`) }}</span>
                  <span class="text-xs font-normal text-fg-dimmed">({{ groupEntry.items.length }})</span>
                </h3>
                <button
                  type="button"
                  class="text-xs text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
                  @click="openCreateService(groupEntry.groupIndex)"
                >
                  <Icon name="mdi:plus" class="w-3.5 h-3.5" />
                  <span>{{ t('Add to this group', '在此分组新增') }}</span>
                </button>
              </div>

              <div
                v-if="groupEntry.activeItems.length === 0 && groupEntry.hiddenItems.length === 0"
                class="p-6 text-center rounded-2xl border border-dashed border-fg/15 text-xs text-fg-dimmed"
                @dragover.prevent
                @drop.prevent="onDropToGroup(groupEntry.groupIndex)"
              >
                {{ t('No matching services in this group. Add one or drag a card here.', '该分组暂无匹配服务，可点击新增或拖入卡片') }}
              </div>

              <div v-else class="space-y-4">
                <!-- Active (Enabled) Services -->
                <div v-if="groupEntry.activeItems.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div
                    v-for="(itemEntry, posIdx) in groupEntry.activeItems"
                    :key="`${groupEntry.groupIndex}-${itemEntry.itemIndex}`"
                    draggable="true"
                    class="group relative p-3.5 rounded-2xl border border-fg/10 hover:border-brand-500/50 bg-fg/[0.02] hover:bg-fg/[0.04] transition-all cursor-grab active:cursor-grabbing flex gap-3.5 items-center"
                    @dragstart="onDragStart(groupEntry.groupIndex, itemEntry.itemIndex)"
                    @dragover.prevent
                    @drop.prevent="onDropOnItem(groupEntry.groupIndex, itemEntry.itemIndex)"
                  >
                    <div class="w-14 h-14 flex-shrink-0 transition-all">
                      <ServiceBaseIcon v-if="itemEntry.item.icon" v-bind="itemEntry.item.icon" />
                      <div
                        v-else
                        class="w-full h-full rounded-2xl border border-dashed border-fg/20 flex items-center justify-center text-fg-dimmed"
                      >
                        <Icon name="mdi:cube-outline" class="w-6 h-6" />
                      </div>
                    </div>

                    <div class="min-w-0 flex-1">
                      <div class="font-semibold text-sm line-clamp-1 flex items-center gap-1.5">
                        <span>{{ itemEntry.item.title || itemEntry.item.type || t('Untitled', '未命名服务') }}</span>
                        <span
                          v-if="itemEntry.item.status?.enabled"
                          class="inline-block w-2 h-2 rounded-full bg-green-500 flex-shrink-0"
                          :title="t('Status check enabled', '状态监测')"
                        />
                      </div>
                      <p class="text-xs text-fg-dimmed line-clamp-1 mt-0.5">
                        {{ itemEntry.item.description || itemEntry.item.link || t('No description', '无描述') }}
                      </p>
                      <div v-if="itemEntry.item.tags?.length" class="flex flex-wrap gap-1 mt-1">
                        <ServiceBaseTag
                          v-for="tagName in itemEntry.item.tags"
                          :key="tagName"
                          :tag="resolveTag(tagName)"
                        />
                      </div>
                    </div>

                    <div class="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <div class="flex items-center gap-1">
                        <button
                          type="button"
                          :title="t('Edit', '编辑')"
                          class="p-1.5 rounded-lg bg-fg/5 hover:bg-brand-600 hover:text-white transition-colors"
                          @click="openEditService(groupEntry.groupIndex, itemEntry.itemIndex)"
                        >
                          <Icon name="mdi:pencil-outline" class="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          :title="t('Duplicate', '复制')"
                          class="p-1.5 rounded-lg bg-fg/5 hover:bg-fg/15 transition-colors"
                          @click="duplicateService(groupEntry.groupIndex, itemEntry.itemIndex)"
                        >
                          <Icon name="mdi:content-copy" class="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          :title="t('Delete', '删除')"
                          class="p-1.5 rounded-lg bg-fg/5 hover:bg-red-500 hover:text-white transition-colors"
                          @click="deleteService(groupEntry.groupIndex, itemEntry.itemIndex)"
                        >
                          <Icon name="mdi:trash-can-outline" class="w-4 h-4" />
                        </button>
                      </div>
                      <div class="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked="true"
                          :title="t('Visible on homepage — click to hide', '当前已启用，点击隐藏卡片')"
                          class="relative inline-flex h-5 w-9 items-center rounded-full bg-brand-600 transition-colors focus:outline-none"
                          @click.stop="toggleServiceEnabled(groupEntry.groupIndex, itemEntry.itemIndex)"
                        >
                          <span class="inline-block h-3.5 w-3.5 transform translate-x-[18px] rounded-full bg-white shadow-sm transition-transform" />
                        </button>
                        <div class="flex items-center gap-0.5">
                          <button
                            type="button"
                            :title="t('Move up', '前移')"
                            :disabled="posIdx === 0"
                            class="p-1 rounded hover:bg-fg/10 text-fg-dimmed disabled:opacity-30"
                            @click="moveService(groupEntry.groupIndex, itemEntry.itemIndex, -1)"
                          >
                            <Icon name="mdi:arrow-up" class="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            :title="t('Move down', '后移')"
                            :disabled="posIdx === groupEntry.activeItems.length - 1"
                            class="p-1 rounded hover:bg-fg/10 text-fg-dimmed disabled:opacity-30"
                            @click="moveService(groupEntry.groupIndex, itemEntry.itemIndex, 1)"
                          >
                            <Icon name="mdi:arrow-down" class="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Hidden (Disabled) Services Auto-sorted to Bottom -->
                <div v-if="groupEntry.hiddenItems.length > 0" class="space-y-2.5 pt-1">
                  <div class="flex items-center gap-2.5 px-1">
                    <span class="text-xs font-medium text-fg-dimmed flex items-center gap-1">
                      <Icon name="mdi:eye-off-outline" class="w-3.5 h-3.5" />
                      <span>{{ t('Hidden', '已隐藏') }} ({{ groupEntry.hiddenItems.length }})</span>
                    </span>
                    <div class="h-px flex-1 bg-fg/10" />
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div
                      v-for="(itemEntry, posIdx) in groupEntry.hiddenItems"
                      :key="`${groupEntry.groupIndex}-hidden-${itemEntry.itemIndex}`"
                      draggable="true"
                      class="group relative p-3.5 rounded-2xl border border-dashed border-fg/15 bg-fg/[0.01] opacity-65 hover:opacity-95 transition-all cursor-grab active:cursor-grabbing flex gap-3.5 items-center"
                      @dragstart="onDragStart(groupEntry.groupIndex, itemEntry.itemIndex)"
                      @dragover.prevent
                      @drop.prevent="onDropOnItem(groupEntry.groupIndex, itemEntry.itemIndex)"
                    >
                      <div class="w-14 h-14 flex-shrink-0 transition-all grayscale">
                        <ServiceBaseIcon v-if="itemEntry.item.icon" v-bind="itemEntry.item.icon" />
                        <div
                          v-else
                          class="w-full h-full rounded-2xl border border-dashed border-fg/20 flex items-center justify-center text-fg-dimmed"
                        >
                          <Icon name="mdi:cube-outline" class="w-6 h-6" />
                        </div>
                      </div>

                      <div class="min-w-0 flex-1">
                        <div class="font-semibold text-sm line-clamp-1 flex items-center gap-1.5">
                          <span>{{ itemEntry.item.title || itemEntry.item.type || t('Untitled', '未命名服务') }}</span>
                          <span class="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-fg/10 text-fg-dimmed flex-shrink-0">
                            {{ t('Hidden', '已隐藏') }}
                          </span>
                        </div>
                        <p class="text-xs text-fg-dimmed line-clamp-1 mt-0.5">
                          {{ itemEntry.item.description || itemEntry.item.link || t('No description', '无描述') }}
                        </p>
                        <div v-if="itemEntry.item.tags?.length" class="flex flex-wrap gap-1 mt-1">
                          <ServiceBaseTag
                            v-for="tagName in itemEntry.item.tags"
                            :key="tagName"
                            :tag="resolveTag(tagName)"
                          />
                        </div>
                      </div>

                      <div class="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <div class="flex items-center gap-1">
                          <button
                            type="button"
                            :title="t('Edit', '编辑')"
                            class="p-1.5 rounded-lg bg-fg/5 hover:bg-brand-600 hover:text-white transition-colors"
                            @click="openEditService(groupEntry.groupIndex, itemEntry.itemIndex)"
                          >
                            <Icon name="mdi:pencil-outline" class="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            :title="t('Duplicate', '复制')"
                            class="p-1.5 rounded-lg bg-fg/5 hover:bg-fg/15 transition-colors"
                            @click="duplicateService(groupEntry.groupIndex, itemEntry.itemIndex)"
                          >
                            <Icon name="mdi:content-copy" class="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            :title="t('Delete', '删除')"
                            class="p-1.5 rounded-lg bg-fg/5 hover:bg-red-500 hover:text-white transition-colors"
                            @click="deleteService(groupEntry.groupIndex, itemEntry.itemIndex)"
                          >
                            <Icon name="mdi:trash-can-outline" class="w-4 h-4" />
                          </button>
                        </div>
                        <div class="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked="false"
                            :title="t('Hidden — click to show on homepage', '当前已隐藏，点击启用显示')"
                            class="relative inline-flex h-5 w-9 items-center rounded-full bg-fg/20 transition-colors focus:outline-none"
                            @click.stop="toggleServiceEnabled(groupEntry.groupIndex, itemEntry.itemIndex)"
                          >
                            <span class="inline-block h-3.5 w-3.5 transform translate-x-1 rounded-full bg-white shadow-sm transition-transform" />
                          </button>
                          <div class="flex items-center gap-0.5">
                            <button
                              type="button"
                              :title="t('Move up', '前移')"
                              :disabled="posIdx === 0"
                              class="p-1 rounded hover:bg-fg/10 text-fg-dimmed disabled:opacity-30"
                              @click="moveService(groupEntry.groupIndex, itemEntry.itemIndex, -1)"
                            >
                              <Icon name="mdi:arrow-up" class="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              :title="t('Move down', '后移')"
                              :disabled="posIdx === groupEntry.hiddenItems.length - 1"
                              class="p-1 rounded hover:bg-fg/10 text-fg-dimmed disabled:opacity-30"
                              @click="moveService(groupEntry.groupIndex, itemEntry.itemIndex, 1)"
                            >
                              <Icon name="mdi:arrow-down" class="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Section 2: Tags Management -->
      <div v-if="activeSection === 'tags'" class="max-w-3xl space-y-5">
        <div class="p-5 rounded-2xl border border-fg/10 space-y-4">
          <h2 class="text-base font-semibold">
            {{ t('Add Tag', '新增标签') }}
          </h2>
          <div class="flex flex-wrap gap-3 items-end">
            <div class="flex-1 min-w-[180px]">
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Tag Name', '标签名称') }}</label>
              <input
                v-model="newTagName"
                type="text"
                :placeholder="t('e.g. Home, Infra, Media, Dev', '例如 内网、影音、AI、常用')"
                class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
                @keyup.enter="addTag"
              >
            </div>
            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Color', '颜色') }}</label>
              <select
                v-model="newTagColor"
                class="px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
              >
                <option v-for="c in tagColors" :key="c" :value="c">
                  {{ c }}
                </option>
              </select>
            </div>
            <button
              type="button"
              :disabled="!newTagName.trim()"
              class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-40"
              @click="addTag"
            >
              {{ t('Add', '添加') }}
            </button>
          </div>
          <div class="flex flex-wrap gap-1.5 pt-1">
            <button
              v-for="c in tagColors"
              :key="c"
              type="button"
              class="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
              :class="[`bg-${c}-500`, newTagColor === c ? 'border-fg scale-110' : 'border-transparent']"
              :title="c"
              @click="newTagColor = c"
            />
          </div>
        </div>

        <div class="p-5 rounded-2xl border border-fg/10 space-y-3">
          <h2 class="text-base font-semibold">
            {{ t('Existing Tags', '已有标签') }} ({{ config.tags.length }})
          </h2>
          <div v-if="config.tags.length === 0" class="text-sm text-fg-dimmed py-6 text-center">
            {{ t('No global tags yet', '暂无全局标签') }}
          </div>
          <div v-else class="space-y-2">
            <div
              v-for="(tag, idx) in config.tags"
              :key="`${tag.name}-${idx}`"
              class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-fg/[0.03] border border-fg/10"
            >
              <div class="flex items-center gap-3">
                <ServiceBaseTag :tag="tag" />
                <select
                  :value="tag.color"
                  class="px-2.5 py-1 rounded-lg bg-fg/5 border border-fg/15 text-xs"
                  @change="updateTagColor(idx, ($event.target as HTMLSelectElement).value as Tag['color'])"
                >
                  <option v-for="c in tagColors" :key="c" :value="c">
                    {{ c }}
                  </option>
                </select>
              </div>
              <button
                type="button"
                class="p-1.5 rounded-lg hover:bg-red-500/15 hover:text-red-500 text-fg-dimmed"
                @click="deleteTag(idx)"
              >
                <Icon name="mdi:trash-can-outline" class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Section 3: General Settings & YAML -->
      <div v-if="activeSection === 'settings'" class="max-w-3xl space-y-5">
        <div class="p-5 rounded-2xl border border-fg/10 space-y-4">
          <h2 class="text-base font-semibold">
            {{ t('General Settings', '基础设置') }}
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Site Title (title)', '网站标题 (title)') }}</label>
              <input
                v-model="config.title"
                type="text"
                class="w-full px-3.5 py-2 rounded-xl bg-fg/5 border border-fg/15 focus:border-brand-500 focus:outline-none text-sm"
                @input="markDirty"
              >
            </div>

            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Theme (theme)', '主题 (theme)') }}</label>
              <select
                v-model="config.theme"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                @change="onThemeChange"
              >
                <option value="system">
                  {{ t('System (system)', '跟随系统 (system)') }}
                </option>
                <option value="light">
                  {{ t('Light (light)', '浅色 (light)') }}
                </option>
                <option value="dark">
                  {{ t('Dark (dark)', '暗色 (dark)') }}
                </option>
                <option value="deep">
                  {{ t('Deep Blue (deep)', '深蓝金 (deep)') }}
                </option>
                <option value="sepia">
                  {{ t('Sepia (sepia)', '护眼米黄 (sepia)') }}
                </option>
                <option value="bluer">
                  {{ t('Bluer (bluer)', '靛蓝 (bluer)') }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Homepage Language (lang)', '首页语言 (lang)') }}</label>
              <select
                v-model="config.lang"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                @change="markDirty"
              >
                <option value="en">
                  English (en)
                </option>
                <option value="zh">
                  中文 (zh)
                </option>
                <option value="ru">
                  Русский (ru)
                </option>
                <option value="de">
                  Deutsch (de)
                </option>
                <option value="fr">
                  Français (fr)
                </option>
                <option value="es">
                  Español (es)
                </option>
                <option value="pl">
                  Polski (pl)
                </option>
                <option value="nl">
                  Nederlands (nl)
                </option>
                <option value="hi">
                  हिंदी (hi)
                </option>
                <option value="ar">
                  العربية (ar)
                </option>
                <option value="gr">
                  Ελληνικά (gr)
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Default Link Target', '默认链接打开方式') }}</label>
              <select
                v-model="config.behaviour.target"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                @change="markDirty"
              >
                <option value="_blank">
                  {{ t('New Tab (_blank)', '新标签页 (_blank)') }}
                </option>
                <option value="_self">
                  {{ t('Same Tab (_self)', '当前页面 (_self)') }}
                </option>
              </select>
            </div>

            <div class="flex items-end pb-2">
              <label class="flex items-center gap-2 text-sm cursor-pointer select-none">
                <input
                  v-model="config.checkUpdates"
                  type="checkbox"
                  class="rounded accent-brand-600"
                  @change="markDirty"
                >
                <span>{{ t('Enable Update Check (checkUpdates)', '启用新版本检查 (checkUpdates)') }}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="p-5 rounded-2xl border border-fg/10 space-y-4">
          <h2 class="text-base font-semibold">
            {{ t('Grid Columns (layout.grid)', '网格列数 (layout.grid)') }}
          </h2>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Small (small)', '小屏 (small)') }}</label>
              <input
                v-model.number="config.layout.grid.small"
                type="number"
                min="1"
                max="6"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                @input="markDirty"
              >
            </div>
            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Medium (medium)', '中屏 (medium)') }}</label>
              <input
                v-model.number="config.layout.grid.medium"
                type="number"
                min="1"
                max="8"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                @input="markDirty"
              >
            </div>
            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('Large (large)', '大屏 (large)') }}</label>
              <input
                v-model.number="config.layout.grid.large"
                type="number"
                min="1"
                max="10"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                @input="markDirty"
              >
            </div>
            <div>
              <label class="block text-xs text-fg-dimmed mb-1">{{ t('XLarge (xlarge)', '超大屏 (xlarge)') }}</label>
              <input
                v-model.number="config.layout.grid.xlarge"
                type="number"
                min="1"
                max="12"
                class="w-full px-3 py-2 rounded-xl bg-fg/5 border border-fg/15 text-sm"
                @input="markDirty"
              >
            </div>
          </div>
        </div>

        <!-- Wallpaper & Weather Panel -->
        <AdminWallpaperWeatherPanel
          v-if="config.appearance && config.weather"
          :appearance="config.appearance"
          :weather="config.weather"
          @dirty="markDirty"
        />

        <details v-if="lastSavedYaml" class="p-5 rounded-2xl border border-fg/10">
          <summary class="text-sm font-semibold cursor-pointer select-none">
            {{ t('View last saved config.yml', '查看最近保存的 config.yml') }}
          </summary>
          <pre class="mt-3 p-4 rounded-xl bg-fg/5 border border-fg/10 text-xs font-mono overflow-x-auto max-h-96">{{ lastSavedYaml }}</pre>
        </details>
      </div>

      <!-- Section 4: Access Control (IP Allowlist) -->
      <AdminAccessControlPanel
        v-if="activeSection === 'access' && config.accessControl"
        ref="accessPanelRef"
        :model-value="config.accessControl"
        @dirty="markDirty"
      />

      <!-- Section 5: Account & Security -->
      <AdminAccountSecurityPanel
        v-if="activeSection === 'account'"
        :current-username="adminUsername"
        :credential-source="adminCredentialSource"
        :updated-at="adminUpdatedAt"
        @updated="onCredentialsUpdated"
      />
    </div>

    <!-- Service Add/Edit Modal -->
    <AdminServiceModal
      :open="serviceModalOpen"
      :is-edit="editingItemIndex !== null"
      :service="editingService"
      :group-index="editingGroupIndex"
      :group-titles="groupTitles"
      :available-tags="config?.tags || []"
      :used-icon-urls="usedIconUrls"
      @close="serviceModalOpen = false"
      @save="onServiceSaved"
    />
  </div>
</template>

<script setup lang="ts">
import type { Tag } from '~/types'
import type { AdminConfig, AdminGroup, AdminService } from '~/types/admin'

const { t, isZh, toggleAdminLang } = useAdminI18n()

useHead({
  title: computed(() => t('Mafl Admin', 'Mafl 后台管理')),
})

const colorMode = useColorMode()

const authLoading = ref(true)
const authEnabled = ref(false)
const authenticated = ref(false)
const adminUsername = ref('admin')
const adminCredentialSource = ref<'file' | 'env'>('env')
const adminUpdatedAt = ref(0)

const loginUsername = ref('admin')
const loginPassword = ref('')
const loginSubmitting = ref(false)
const loginError = ref('')

const config = ref<AdminConfig | null>(null)
const lastSavedYaml = ref('')
const dirty = ref(false)
const saving = ref(false)
const toast = ref<{ type: 'success' | 'error', message: string } | null>(null)

type SectionId = 'services' | 'tags' | 'settings' | 'access' | 'account'
const activeSection = ref<SectionId>('services')
const accessPanelRef = ref<{ refreshStatus: () => Promise<void> } | null>(null)
const navTabs = computed<Array<{ id: SectionId, label: string, icon: string }>>(() => [
  { id: 'services', label: t('Services', '服务与分组'), icon: 'mdi:view-grid-outline' },
  { id: 'tags', label: t('Tags', '标签管理'), icon: 'mdi:tag-multiple-outline' },
  { id: 'settings', label: t('Settings', '基础设置'), icon: 'mdi:tune-variant' },
  { id: 'access', label: t('Access Control', '访问控制'), icon: 'mdi:shield-lock-outline' },
  { id: 'account', label: t('Account', '账号安全'), icon: 'mdi:account-key-outline' },
])

const selectedGroupFilter = ref(-1)
const filterText = ref('')

// Drag state
const dragging = ref<{ groupIndex: number, itemIndex: number } | null>(null)
const dragOverGroup = ref<number | null>(null)

// Service modal state
const serviceModalOpen = ref(false)
const editingGroupIndex = ref(0)
const editingItemIndex = ref<number | null>(null)
const editingService = ref<AdminService | null>(null)

// Tag management
const tagColors: Tag['color'][] = [
  'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal',
  'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose',
]
const newTagName = ref('')
const newTagColor = ref<Tag['color']>('blue')

function showToast(type: 'success' | 'error', message: string) {
  toast.value = { type, message }
  if (type === 'success') {
    setTimeout(() => {
      if (toast.value?.message === message) {
        toast.value = null
      }
    }, 3500)
  }
}

function markDirty() {
  dirty.value = true
}

const totalServicesCount = computed(() =>
  (config.value?.services || []).reduce((sum, g) => sum + g.items.length, 0),
)

const groupTitles = computed(() =>
  (config.value?.services || []).map((g) => g.title),
)

const usedIconUrls = computed(() => {
  const urls = new Set<string>()
  for (const group of config.value?.services || []) {
    for (const item of group.items) {
      if (item.icon?.url) {
        urls.add(item.icon.url)
      }
    }
  }
  return Array.from(urls)
})

const visibleGroups = computed(() => {
  if (!config.value) {
    return []
  }
  const keyword = filterText.value.trim().toLowerCase()
  const list: Array<{
    groupIndex: number
    group: AdminGroup
    items: Array<{ itemIndex: number, item: AdminService }>
    activeItems: Array<{ itemIndex: number, item: AdminService }>
    hiddenItems: Array<{ itemIndex: number, item: AdminService }>
  }> = []

  config.value.services.forEach((group, groupIndex) => {
    if (selectedGroupFilter.value !== -1 && selectedGroupFilter.value !== groupIndex) {
      return
    }
    const items = group.items
      .map((item, itemIndex) => ({ itemIndex, item }))
      .filter(({ item }) => {
        if (!keyword) {
          return true
        }
        return (
          (item.title || '').toLowerCase().includes(keyword)
          || (item.description || '').toLowerCase().includes(keyword)
          || (item.link || '').toLowerCase().includes(keyword)
        )
      })
    const activeItems = items.filter(({ item }) => item.enabled !== false)
    const hiddenItems = items.filter(({ item }) => item.enabled === false)
    list.push({ groupIndex, group, items, activeItems, hiddenItems })
  })

  return list
})

function resolveTag(tagName: string): Tag {
  return config.value?.tags.find((t) => t.name === tagName) || { name: tagName, color: 'blue' }
}

async function fetchAuthAndConfig() {
  authLoading.value = true
  try {
    const status = await $fetch<{
      enabled: boolean
      authenticated: boolean
      username?: string
      credentialSource?: 'file' | 'env'
      updatedAt?: number
    }>('/api/admin/auth/status')
    authEnabled.value = status.enabled
    authenticated.value = status.authenticated
    if (status.authenticated) {
      adminUsername.value = status.username || 'admin'
      adminCredentialSource.value = status.credentialSource || 'env'
      adminUpdatedAt.value = status.updatedAt || 0
      await loadConfigData()
    }
  } catch {
    authEnabled.value = false
    authenticated.value = false
  } finally {
    authLoading.value = false
  }
}

async function loadConfigData() {
  const data = await $fetch<{ config: AdminConfig, rawYaml: string }>('/api/admin/config')
  config.value = data.config
  lastSavedYaml.value = data.rawYaml
  dirty.value = false
}

async function handleLogin() {
  loginSubmitting.value = true
  loginError.value = ''
  try {
    const res = await $fetch<{
      authenticated: boolean
      username?: string
      credentialSource?: 'file' | 'env'
    }>('/api/admin/auth/login', {
      method: 'POST',
      body: {
        username: loginUsername.value.trim(),
        password: loginPassword.value,
      },
    })
    loginPassword.value = ''
    authenticated.value = true
    adminUsername.value = res.username || loginUsername.value.trim()
    adminCredentialSource.value = res.credentialSource || 'env'
    await loadConfigData()
  } catch (err: any) {
    loginError.value = err?.data?.statusMessage || t('Sign in failed. Please check your username or password.', '登录失败，请检查账号或密码')
  } finally {
    loginSubmitting.value = false
  }
}

function onCredentialsUpdated(payload: { username: string, credentialSource: 'file' | 'env', updatedAt: number }) {
  adminUsername.value = payload.username
  loginUsername.value = payload.username
  adminCredentialSource.value = payload.credentialSource
  adminUpdatedAt.value = payload.updatedAt
  showToast('success', t(`Admin account updated to "${payload.username}". New credentials are active.`, `管理员账号已更新为「${payload.username}」，新凭证已生效！`))
}

async function handleLogout() {
  if (dirty.value && !window.confirm(t('You have unsaved changes. Sign out anyway?', '当前还有未保存的配置修改，确认直接退出登录吗？'))) {
    return
  }
  await $fetch('/api/admin/auth/logout', { method: 'POST' })
  authenticated.value = false
  config.value = null
  dirty.value = false
}

async function saveConfig() {
  if (!config.value) {
    return
  }
  saving.value = true
  try {
    const res = await $fetch<{ ok: boolean, rawYaml: string }>('/api/admin/config', {
      method: 'PUT',
      body: config.value,
    })
    lastSavedYaml.value = res.rawYaml
    dirty.value = false
    await accessPanelRef.value?.refreshStatus()
    showToast('success', t('Saved to config.yml! Homepage has been synced.', '配置已保存到 config.yml，首页已同步更新！'))
  } catch (err: any) {
    showToast('error', err?.data?.statusMessage || t('Failed to save configuration', '保存配置失败'))
  } finally {
    saving.value = false
  }
}

// Group operations
function addGroup() {
  if (!config.value) {
    return
  }
  const name = window.prompt(
    t('Enter new group name:', '请输入新分组名称：'),
    t(`New Group ${config.value.services.length + 1}`, `新分组 ${config.value.services.length + 1}`),
  )
  if (name === null) {
    return
  }
  config.value.services.push({
    title: name.trim() || t(`Group ${config.value.services.length + 1}`, `分组 ${config.value.services.length + 1}`),
    items: [],
  })
  selectedGroupFilter.value = config.value.services.length - 1
  markDirty()
}

function renameGroup(gIdx: number) {
  if (!config.value) {
    return
  }
  const current = config.value.services[gIdx]?.title || ''
  const next = window.prompt(t('Rename group:', '修改分组名称：'), current)
  if (next === null) {
    return
  }
  config.value.services[gIdx].title = next.trim()
  markDirty()
}

function moveGroup(gIdx: number, delta: number) {
  if (!config.value) {
    return
  }
  const target = gIdx + delta
  if (target < 0 || target >= config.value.services.length) {
    return
  }
  const list = config.value.services
  const [moved] = list.splice(gIdx, 1)
  list.splice(target, 0, moved)
  if (selectedGroupFilter.value === gIdx) {
    selectedGroupFilter.value = target
  }
  markDirty()
}

function deleteGroup(gIdx: number) {
  if (!config.value) {
    return
  }
  const group = config.value.services[gIdx]
  if (
    group.items.length > 0
    && !window.confirm(
      t(
        `Group "${group.title || 'Untitled'}" contains ${group.items.length} services. Delete them all?`,
        `分组「${group.title || '未命名'}」内有 ${group.items.length} 个服务，确认一起删除吗？`,
      ),
    )
  ) {
    return
  }
  config.value.services.splice(gIdx, 1)
  if (selectedGroupFilter.value >= config.value.services.length) {
    selectedGroupFilter.value = -1
  }
  markDirty()
}

// Service operations
function openCreateService(groupIndex: number) {
  if (!config.value) {
    return
  }
  if (config.value.services.length === 0) {
    config.value.services.push({ title: t('Default', '默认分组'), items: [] })
  }
  editingGroupIndex.value = Math.min(Math.max(groupIndex, 0), config.value.services.length - 1)
  editingItemIndex.value = null
  editingService.value = null
  serviceModalOpen.value = true
}

function openEditService(groupIndex: number, itemIndex: number) {
  if (!config.value) {
    return
  }
  editingGroupIndex.value = groupIndex
  editingItemIndex.value = itemIndex
  editingService.value = JSON.parse(JSON.stringify(config.value.services[groupIndex].items[itemIndex]))
  serviceModalOpen.value = true
}

function onServiceSaved(payload: { service: AdminService, groupIndex: number }) {
  if (!config.value) {
    return
  }
  if (editingItemIndex.value === null) {
    config.value.services[payload.groupIndex].items.push(payload.service)
  } else if (payload.groupIndex === editingGroupIndex.value) {
    config.value.services[payload.groupIndex].items.splice(editingItemIndex.value, 1, payload.service)
  } else {
    config.value.services[editingGroupIndex.value].items.splice(editingItemIndex.value, 1)
    config.value.services[payload.groupIndex].items.push(payload.service)
  }
  serviceModalOpen.value = false
  markDirty()
}

function duplicateService(groupIndex: number, itemIndex: number) {
  if (!config.value) {
    return
  }
  const copy = JSON.parse(JSON.stringify(config.value.services[groupIndex].items[itemIndex])) as AdminService
  copy.title = copy.title ? `${copy.title} (${t('Copy', '副本')})` : t('Service Copy', '服务副本')
  config.value.services[groupIndex].items.splice(itemIndex + 1, 0, copy)
  markDirty()
}

function deleteService(groupIndex: number, itemIndex: number) {
  if (!config.value) {
    return
  }
  const item = config.value.services[groupIndex].items[itemIndex]
  if (!window.confirm(t(`Delete service "${item.title || 'Untitled'}"?`, `确认删除服务「${item.title || '未命名'}」吗？`))) {
    return
  }
  config.value.services[groupIndex].items.splice(itemIndex, 1)
  markDirty()
}

function toggleServiceEnabled(groupIndex: number, itemIndex: number) {
  if (!config.value) {
    return
  }
  const item = config.value.services[groupIndex].items[itemIndex]
  if (item.enabled === false) {
    delete item.enabled
  } else {
    item.enabled = false
  }
  markDirty()
}

function moveService(groupIndex: number, itemIndex: number, delta: number) {
  if (!config.value) {
    return
  }
  const items = config.value.services[groupIndex].items
  const isHidden = items[itemIndex]?.enabled === false
  let target = itemIndex + delta
  while (target >= 0 && target < items.length) {
    if ((items[target]?.enabled === false) === isHidden) {
      break
    }
    target += delta
  }
  if (target < 0 || target >= items.length) {
    return
  }
  const [moved] = items.splice(itemIndex, 1)
  items.splice(target, 0, moved)
  markDirty()
}

// Drag & drop
function onDragStart(groupIndex: number, itemIndex: number) {
  dragging.value = { groupIndex, itemIndex }
}

function onDropOnItem(targetGroupIndex: number, targetItemIndex: number) {
  if (!config.value || !dragging.value) {
    return
  }
  const { groupIndex: srcGroup, itemIndex: srcItem } = dragging.value
  dragging.value = null
  dragOverGroup.value = null

  if (srcGroup === targetGroupIndex && srcItem === targetItemIndex) {
    return
  }

  const targetWasHidden = config.value.services[targetGroupIndex]?.items[targetItemIndex]?.enabled === false
  const [moved] = config.value.services[srcGroup].items.splice(srcItem, 1)
  if (!moved) {
    return
  }

  if (targetWasHidden) {
    moved.enabled = false
  } else {
    delete moved.enabled
  }

  const adjustedTarget = srcGroup === targetGroupIndex && srcItem < targetItemIndex
    ? targetItemIndex - 1
    : targetItemIndex
  config.value.services[targetGroupIndex].items.splice(adjustedTarget, 0, moved)
  markDirty()
}

function onDropToGroup(targetGroupIndex: number) {
  if (!config.value || !dragging.value) {
    return
  }
  const { groupIndex: srcGroup, itemIndex: srcItem } = dragging.value
  dragging.value = null
  dragOverGroup.value = null

  if (srcGroup === targetGroupIndex) {
    return
  }

  const [moved] = config.value.services[srcGroup].items.splice(srcItem, 1)
  config.value.services[targetGroupIndex].items.push(moved)
  markDirty()
}

// Tags
function addTag() {
  if (!config.value || !newTagName.value.trim()) {
    return
  }
  const name = newTagName.value.trim()
  if (config.value.tags.some((t) => t.name === name)) {
    showToast('error', t(`Tag "${name}" already exists`, `标签「${name}」已存在`))
    return
  }
  config.value.tags.push({ name, color: newTagColor.value })
  newTagName.value = ''
  markDirty()
}

function updateTagColor(idx: number, color: Tag['color']) {
  if (!config.value) {
    return
  }
  config.value.tags[idx].color = color
  markDirty()
}

function deleteTag(idx: number) {
  if (!config.value) {
    return
  }
  const removed = config.value.tags[idx]
  config.value.tags.splice(idx, 1)
  for (const group of config.value.services) {
    for (const item of group.items) {
      if (item.tags) {
        item.tags = item.tags.filter((name) => name !== removed.name)
      }
    }
  }
  markDirty()
}

function onThemeChange() {
  if (config.value) {
    colorMode.preference = config.value.theme
    markDirty()
  }
}

function onKeyDown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && authenticated.value && dirty.value) {
    event.preventDefault()
    saveConfig()
  }
}

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (dirty.value) {
    event.preventDefault()
    event.returnValue = ''
  }
}

onBeforeRouteLeave(() => {
  if (dirty.value) {
    return window.confirm(t('You have unsaved changes. Leave the admin panel anyway?', '你有尚未保存的配置修改，确定要离开后台管理页面吗？'))
  }
  return true
})

onMounted(() => {
  fetchAuthAndConfig()
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('beforeunload', onBeforeUnload)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('beforeunload', onBeforeUnload)
})
</script>
