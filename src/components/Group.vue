<template>
  <div class="py-8">
    <h2
      v-if="title"
      class="text-base font-semibold tracking-tight pb-3 px-3"
      :class="hasWallpaper ? 'text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]' : 'text-fg/75'"
    >
      {{ title }}
    </h2>
    <div :class="gridClasses">
      <template v-for="item in items" :key="item.id">
        <Item v-bind="item" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ComputedRef } from 'vue'
import type { Layout, Service } from '~/types'

export interface Props {
  title?: string
  items: Service[]
  grid: Layout['grid']
}

const props = defineProps<Props>()
const hasWallpaper = inject<ComputedRef<boolean>>('maflHasWallpaper', computed(() => false))
const mobileCompact = inject<ComputedRef<boolean>>('maflMobileCompact', computed(() => false))

const gridClasses = computed(() => [
  'grid',
  mobileCompact.value ? 'grid-cols-2' : 'grid-cols-1',
  `sm:grid-cols-${props.grid.small}`,
  `md:grid-cols-${props.grid.medium}`,
  `lg:grid-cols-${props.grid.large}`,
  `xl:grid-cols-${props.grid.xlarge}`,
  mobileCompact.value ? 'gap-2 sm:gap-2 lg:gap-2.5' : 'gap-1.5 lg:gap-2.5',
])
</script>
