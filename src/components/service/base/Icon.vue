<template>
  <div :class="wrapClasses" :style="wrapStyles">
    <Icon v-if="props?.name" :name="props.name" :class="vectorClasses" />
    <img v-else-if="props?.url" :src="props.url" alt="" decoding="async" :class="imageClasses">
  </div>
</template>

<script setup lang="ts">
import type { ServiceIcon } from '~/types'

const props = defineProps<ServiceIcon>()

const hasWrap = computed(() => props?.wrap !== false)

const wrapClasses = computed(() => [
  'flex items-center justify-center h-full w-full rounded-2xl overflow-hidden transition-all duration-200 ease-out',
  'group-hover:scale-[1.06] group-hover:-translate-y-0.5',
  hasWrap.value ? 'p-1.5 sm:p-2.5' : 'p-0',
  !props?.background
    ? 'bg-white/95 dark:bg-white/[0.07] ring-1 ring-black/[0.06] dark:ring-white/[0.10] shadow-[0_2px_10px_-3px_rgba(0,0,0,0.10),0_1px_2px_rgba(0,0,0,0.05)] group-hover:shadow-[0_8px_18px_-6px_rgba(0,0,0,0.16)] dark:shadow-none'
    : 'ring-1 ring-black/[0.06] dark:ring-white/[0.10] shadow-sm',
])

const vectorClasses = 'block h-full w-full'

const imageClasses = computed(() => [
  'block h-full w-full object-contain',
  hasWrap.value ? 'rounded-lg drop-shadow-[0_1px_2px_rgba(0,0,0,0.06)]' : '',
])

const wrapStyles = computed(() => ({
  background: props?.background,
  color: props?.color,
}))
</script>
