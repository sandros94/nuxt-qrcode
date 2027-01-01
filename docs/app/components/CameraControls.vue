<script setup lang="ts">
import type { CameraConstraints, CameraState } from 'nuxt-qrcode/vue'

const { state } = defineProps<{ state: CameraState }>()
const constraints = defineModel<CameraConstraints>({ required: true })
const torch = defineModel<boolean>('torch', { required: true })

const modes = {
  resizeMode: 'Resize mode',
  focusMode: 'Focus mode',
  exposureMode: 'Exposure mode',
  whiteBalanceMode: 'White balance',
} as const
const numbers = {
  width: 'Width (px)',
  height: 'Height (px)',
  aspectRatio: 'Aspect ratio',
  frameRate: 'Frame rate (fps)',
  zoom: 'Zoom',
  pan: 'Pan',
  tilt: 'Tilt',
  focusDistance: 'Focus distance',
  exposureCompensation: 'Exposure compensation',
  exposureTime: 'Exposure time',
  iso: 'ISO',
  colorTemperature: 'Color temperature',
  brightness: 'Brightness',
  contrast: 'Contrast',
  saturation: 'Saturation',
  sharpness: 'Sharpness',
} as const
const effects = {
  backgroundBlur: 'Blur background',
  backgroundSegmentationMask: 'Background mask',
  eyeGazeCorrection: 'Eye gaze correction',
  faceFraming: 'Face framing',
} as const
const manual = {
  focusDistance: 'focusMode',
  exposureTime: 'exposureMode',
  iso: 'exposureMode',
  colorTemperature: 'whiteBalanceMode',
} as const
const hasTorch = computed(() => {
  const supported = state.capabilities.torch
  return Array.isArray(supported) ? supported.includes(true) : supported
})
const ranges = computed(() => {
  return (Object.keys(numbers) as (keyof typeof numbers)[]).flatMap((key) => {
    const range = state.capabilities[key]
    if (range?.min == null || range.max == null || range.min >= range.max) return []
    const mode = manual[key as keyof typeof manual]
    if (mode && state.capabilities[mode]?.includes('manual') && state.settings[mode] !== 'manual')
      return []
    const step =
      'step' in range && typeof range.step === 'number' && range.step > 0
        ? range.step
        : key === 'width' || key === 'height'
          ? 1
          : 'any'
    return [{ key, min: range.min, max: range.max, step }]
  })
})

function changeMode(key: keyof typeof modes, event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) return
  const next = { ...constraints.value, [key]: event.target.value }
  if (event.target.value !== 'manual') {
    for (const setting of Object.keys(manual) as (keyof typeof manual)[]) {
      if (manual[setting] === key) delete next[setting]
    }
  }
  constraints.value = next
}

function changeNumber(key: keyof typeof numbers, event: Event) {
  const field = event.target
  if (!(field instanceof HTMLInputElement) || !field.reportValidity()) return
  constraints.value = { ...constraints.value, [key]: field.valueAsNumber }
}

function changePoint(axis: 'x' | 'y', event: Event) {
  const field = event.target
  if (!(field instanceof HTMLInputElement) || !field.reportValidity()) return
  const point = state.settings.pointsOfInterest?.[0] ?? { x: 0.5, y: 0.5 }
  constraints.value = {
    ...constraints.value,
    pointsOfInterest: [{ ...point, [axis]: field.valueAsNumber }],
  }
}
</script>

<template>
  <label v-if="hasTorch">
    <input v-model="torch" type="checkbox" /> Flashlight
    <span v-if="state.settings.torch !== undefined" class="text-muted"
      >(reported {{ state.settings.torch ? 'on' : 'off' }})</span
    >
  </label>
  <template v-for="(name, key) in modes" :key="key">
    <label v-if="(state.capabilities[key]?.length ?? 0) > 1"
      >{{ name }}
      <select :value="state.settings[key] ?? ''" @change="changeMode(key, $event)">
        <option disabled value="">Choose a mode</option>
        <option v-for="mode in state.capabilities[key]" :key="mode">{{ mode }}</option>
      </select>
    </label>
  </template>
  <label v-for="{ key, min, max, step } in ranges" :key="key"
    >{{ numbers[key] }}
    <input
      type="number"
      required
      :min="min"
      :max="max"
      :step="step"
      :value="state.settings[key]"
      @change="changeNumber(key, $event)"
    />
  </label>
  <template v-if="state.capabilities.pointsOfInterest || state.settings.pointsOfInterest">
    <label v-for="axis in ['x', 'y'] as const" :key="axis"
      >Point of interest ({{ axis }})
      <input
        type="number"
        required
        min="0"
        max="1"
        step="any"
        :value="state.settings.pointsOfInterest?.[0]?.[axis] ?? 0.5"
        @change="changePoint(axis, $event)"
      />
    </label>
  </template>
  <template v-for="(name, key) in effects" :key="key">
    <label
      v-if="state.capabilities[key]?.includes(true) && state.capabilities[key]?.includes(false)"
    >
      <input
        type="checkbox"
        :checked="state.settings[key]"
        @change="constraints = { ...constraints, [key]: !state.settings[key] }"
      />
      {{ name }}
    </label>
  </template>
</template>
