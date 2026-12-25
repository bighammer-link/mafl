<template>
  <ClientOnly v-if="isDynamicPlugin">
    <Component :is="component" v-bind="props" />

    <template #fallback>
      <ServicePlaceholder :animate="false" />
    </template>
  </ClientOnly>
  <ServiceBase v-else v-bind="props" />
</template>

<script setup lang="ts">
import ServicePlaceholder from './service/Placeholder.vue'
import type { Service } from '~/types'

const props = defineProps<Service>()

const isDynamicPlugin = computed(() =>
  props.type === 'ip-api' || props.type === 'openweathermap',
)

function resolveByTypeComponent(type: string) {
  if (type === 'ip-api') {
    return resolveComponent('ServiceIpApi')
  }

  if (type === 'openweathermap') {
    return resolveComponent('ServiceOpenWeatherMap')
  }

  return resolveComponent('ServiceBase')
}

const component = props.type
  ? resolveByTypeComponent(props.type)
  : resolveComponent('ServiceBase')
</script>
