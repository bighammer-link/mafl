<template>
  <ServicePlaceholder v-if="loadingOverlay" />
  <Component
    :is="isLink ? 'a' : 'div'"
    v-else
    :href="link"
    :target="target"
    class="group flex items-center rounded-2xl border transition-all duration-200"
    :class="[
      mobileCompact ? 'p-2.5 gap-2.5 sm:px-3.5 sm:py-3 sm:gap-3.5' : 'px-3.5 py-3 gap-3.5',
      hasWallpaper
        ? 'bg-white/75 dark:bg-neutral-900/65 backdrop-blur-md border-white/40 dark:border-white/15 shadow-[0_4px_20px_-6px_rgba(0,0,0,0.22)] hover:bg-white/90 dark:hover:bg-neutral-900/80 hover:border-white/60 dark:hover:border-white/25'
        : 'border-transparent hover:border-fg/10 hover:bg-fg/[0.03] dark:hover:bg-fg/[0.06] hover:shadow-[0_4px_16px_-6px_rgba(0,0,0,0.08)]',
    ]"
  >
    <div class="flex-shrink-0 flex">
      <div
        class="self-center"
        :class="mobileCompact ? 'w-10 h-10 sm:w-14 sm:h-14' : 'w-14 h-14'"
      >
        <slot name="icon" :service="data">
          <ServiceBaseIcon v-if="icon" v-bind="icon" />
        </slot>
      </div>
    </div>
    <div class="min-w-0 flex-1">
      <h3
        class="pr-1 font-semibold tracking-[-0.01em] line-clamp-1 flex gap-1.5 sm:gap-2 items-center group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors"
        :class="mobileCompact ? 'text-[13px] sm:text-[15px]' : 'text-[15px]'"
      >
        <slot name="title" :service="data">
          {{ title }}
        </slot>
        <slot v-if="status && status.enabled" name="status" :data="data">
          <ServiceBaseStatus :ping="{ ...data?.ping, animation: status?.animation }" />
        </slot>
      </h3>

      <p
        v-if="description"
        class="text-fg-dimmed/90 line-clamp-1 mt-0.5"
        :class="mobileCompact ? 'text-[11px] sm:text-xs' : 'text-xs'"
      >
        <slot name="description" :service="data">
          {{ description }}
        </slot>
      </p>
      <div v-if="tags.length" class="flex flex-wrap gap-1 mt-1.5">
        <ServiceBaseTag
          v-for="(tag, key) in tags"
          :key="key"
          :tag="tag"
        />
      </div>
    </div>
  </Component>
</template>

<script setup lang="ts">
import type { ComputedRef } from 'vue'
import type { Service, ServiceClient } from '~/types'

const props = defineProps<ServiceClient<Service>>()
const hasWallpaper = inject<ComputedRef<boolean>>('maflHasWallpaper', computed(() => false))
const mobileCompact = inject<ComputedRef<boolean>>('maflMobileCompact', computed(() => false))

const { $settings } = useNuxtApp()
const isLink = computed(() => isUrl(props.link || ''))
const target = computed(() => props.target || $settings.behaviour.target)

const immediate = computed(() => props.status?.enabled || !!props.type || false)
const { data, pauseUpdate } = useServiceData<Service>(props, {
  immediate: immediate.value,
})

const loadingOverlay = computed(() => {
  if (props.type && !data.value) {
    return true
  }

  return false
})

defineExpose({ data })

onBeforeUnmount(pauseUpdate)
</script>
