<script setup lang="ts">
const model = defineModel<number>()
withDefaults(
  defineProps<{
    label: string
    part?: string
    fallback: number
    min?: number
    max?: number
    step?: number
  }>(),
  { min: 0, max: 1, step: 0.01 },
)
</script>

<template>
  <label class="grid gap-2 text-sm font-medium text-highlighted">
    <span class="flex items-center justify-between gap-2">
      {{ label }}
      <span class="font-mono text-xs font-normal text-muted">{{ model ?? fallback }}</span>
    </span>
    <input
      type="range"
      :aria-label="part ? `${part} ${label}` : label"
      class="h-6 w-full cursor-pointer accent-primary"
      :value="model ?? fallback"
      :min="min"
      :max="max"
      :step="step"
      @input="model = ($event.target as HTMLInputElement).valueAsNumber"
    />
  </label>
</template>
