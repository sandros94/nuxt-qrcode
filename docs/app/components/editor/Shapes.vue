<script setup lang="ts">
import { SVG_MARKER_VARIANTS, SVG_VARIANTS } from 'nuxt-qrcode/core'
import type { QRcodeSettings, SVGParts, SVGVariant } from 'nuxt-qrcode/core'

const settings = defineModel<QRcodeSettings>({ required: true })
defineProps<{ expanded: boolean }>()

const variants = [...SVG_VARIANTS]
const markers = [...SVG_MARKER_VARIANTS]
const shapes = computed(() => {
  const variant = settings.value.variant ?? 'default'
  if (typeof variant === 'object') return variant
  const marker = variant === 'dots' ? 'default' : variant
  return { pixel: variant, marker, inner: marker }
})
const parts = [
  { key: 'pixel', label: 'Pixels' },
  { key: 'marker', label: 'Outer markers' },
  { key: 'inner', label: 'Inner markers' },
] as const

type Part = (typeof parts)[number]['key']

function partValue<T extends string | number>(
  value: T | SVGParts<T> | undefined,
  part: Part,
): T | undefined {
  if (typeof value !== 'object') return value
  return value[part] ?? (part === 'inner' ? value.marker : undefined)
}

function changeVariant(part: Part, variant: SVGVariant) {
  settings.value.variant = { ...shapes.value, [part]: variant }
}

function changeRadius(part: Part, radius: number) {
  const current = settings.value.radius ?? 0.5
  const radii =
    typeof current === 'number' ? { pixel: current, marker: current, inner: current } : current
  settings.value.radius = { ...radii, [part]: radius }
}
</script>

<template>
  <div class="grid gap-4">
    <UFormField label="Variant">
      <USelect
        :model-value="
          typeof settings.variant === 'object' ? undefined : (settings.variant ?? 'default')
        "
        :items="variants"
        placeholder="Custom shapes"
        class="w-full"
        @update:model-value="settings.variant = $event"
      />
    </UFormField>

    <template v-if="expanded">
      <EditorRange
        v-if="typeof settings.radius !== 'object'"
        v-model="settings.radius"
        label="Radius"
        :fallback="0.5"
      />
      <UButton
        v-else
        label="Reset all radii to 0.5"
        color="neutral"
        variant="outline"
        @click="settings.radius = 0.5"
      />

      <details
        class="rounded-lg border border-default px-4 py-3"
        :open="typeof settings.radius === 'object' || typeof settings.variant === 'object'"
      >
        <summary class="cursor-pointer text-sm font-medium text-highlighted">
          Pixel and marker shapes
        </summary>
        <div v-for="{ key, label } in parts" :key="key" class="mt-4 grid grid-cols-2 gap-4">
          <UFormField :label="label">
            <USelect
              :model-value="partValue(shapes, key) ?? 'default'"
              :items="key === 'pixel' ? variants : markers"
              placeholder="Default"
              class="w-full"
              @update:model-value="changeVariant(key, $event)"
            />
          </UFormField>
          <EditorRange
            :model-value="partValue(settings.radius, key)"
            label="Radius"
            :part="label"
            :fallback="0.5"
            @update:model-value="changeRadius(key, $event ?? 0.5)"
          />
        </div>
      </details>
    </template>
  </div>
</template>
