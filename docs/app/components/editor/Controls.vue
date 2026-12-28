<script setup lang="ts">
import type { QRcodeSettings } from 'nuxt-qrcode/core'

const settings = defineModel<QRcodeSettings>({ required: true })
defineProps<{ expanded: boolean }>()

const colors = [
  { key: 'foreground', label: 'Foreground', fallback: '#000000' },
  { key: 'background', label: 'Background', fallback: '#ffffff' },
] as const
const corrections: NonNullable<QRcodeSettings['ecc']>[] = ['L', 'M', 'Q', 'H']
const versions = Array.from({ length: 40 }, (_, i) => i + 1)
const masks = [
  { label: 'Automatic', value: -1 },
  ...Array.from({ length: 8 }, (_, i) => ({ label: String(i), value: i })),
]
</script>

<template>
  <div class="grid gap-5">
    <div class="grid grid-cols-2 gap-3">
      <label
        v-for="{ key, label, fallback } in colors"
        :key="key"
        class="grid gap-1 text-sm font-medium text-highlighted"
      >
        {{ label }}
        <span
          class="flex items-center gap-2 rounded-md bg-default px-2 py-1.5 ring ring-inset ring-accented"
        >
          <input
            type="color"
            class="size-7 shrink-0 cursor-pointer bg-transparent"
            :value="settings[key] ?? fallback"
            @input="settings[key] = ($event.target as HTMLInputElement).value"
          />
          <span class="font-mono text-xs font-normal">{{ settings[key] ?? fallback }}</span>
        </span>
      </label>
    </div>
    <USwitch v-if="expanded" v-model="settings.invert" label="Invert colors" />

    <EditorShapes v-model="settings" :expanded="expanded" />

    <template v-if="expanded">
      <div class="grid grid-cols-2 gap-4">
        <EditorRange
          v-model="settings.pixelSize"
          label="Pixel size"
          :fallback="20"
          :min="1"
          :max="64"
          :step="1"
        />
        <EditorRange v-model="settings.pixelPadding" label="Pixel padding" :fallback="0.1" />
      </div>

      <fieldset class="grid min-w-0 gap-4 border-t border-default pt-4">
        <legend class="pr-3 font-semibold text-highlighted">Encoding</legend>
        <div class="grid grid-cols-2 gap-4">
          <UFormField label="Error correction">
            <USelect
              :model-value="settings.ecc ?? 'M'"
              :items="corrections"
              class="w-full"
              @update:model-value="settings.ecc = $event"
            />
          </UFormField>
          <UFormField label="Mask pattern">
            <USelect
              :model-value="settings.maskPattern ?? -1"
              :items="masks"
              class="w-full"
              @update:model-value="settings.maskPattern = $event"
            />
          </UFormField>
          <UFormField label="Min version">
            <USelect
              :model-value="settings.minVersion ?? 1"
              :items="versions.slice(0, settings.maxVersion ?? 40)"
              class="w-full"
              @update:model-value="settings.minVersion = $event"
            />
          </UFormField>
          <UFormField label="Max version">
            <USelect
              :model-value="settings.maxVersion ?? 40"
              :items="versions.slice((settings.minVersion ?? 1) - 1)"
              class="w-full"
              @update:model-value="settings.maxVersion = $event"
            />
          </UFormField>
        </div>
        <USwitch
          :model-value="settings.boostEcc ?? true"
          label="Boost error correction"
          description="Use the strongest level that fits the grid. Turn off to use the exact level you chose."
          @update:model-value="settings.boostEcc = $event"
        />
        <EditorRange
          v-model="settings.border"
          label="Border (modules)"
          :fallback="4"
          :max="16"
          :step="1"
        />
        <p class="text-sm text-muted">
          Keep a
          <ULink to="https://www.qrcode.com/en/howto/code.html" target="_blank" class="underline"
            >four-module margin</ULink
          >
          on all sides. Reduce the border only if your layout provides the rest.
        </p>
      </fieldset>
    </template>
  </div>
</template>
