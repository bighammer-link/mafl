<template>
  <div class="px-3.5 py-3 flex items-center gap-3.5">
    <div class="flex-shrink-0 flex">
      <div class="self-center w-14 h-14 overflow-hidden rounded-2xl border border-black/5" :class="{ 'animate-pulse': props.animate }">
        <div class="bg-fg/5 dark:bg-fg/10 h-full w-full" />
      </div>
    </div>
    <div>
      <h3 class="text-base" :class="{ 'animate-pulse': props.animate }">
        <span class="inline-block min-h-[1em] w-[110px] flex-auto cursor-wait bg-fg/5 dark:bg-fg/10 align-middle opacity-50 rounded" />
      </h3>
      <p class="text-xs text-black/50 mt-1" :class="{ 'animate-pulse': props.animate }">
        <span class="inline-block min-h-[1em] w-[160px] flex-auto cursor-wait bg-fg/5 dark:bg-fg/10 align-middle opacity-50 rounded" />
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{ animate?: boolean }>(), {
  animate: true,
})
</script>
