<script setup lang="ts">
import { BARCODE_READER_FORMATS } from '../_internal/formats'
import QRcodeStream, {
  type QRcodeStreamEmits as BarcodeStreamEmits,
  type QRcodeStreamProps as BarcodeStreamProps,
  type QRcodeStreamSlots as BarcodeStreamSlots,
} from './qrcode-stream.vue'

export type { BarcodeStreamEmits, BarcodeStreamProps, BarcodeStreamSlots }

const props = withDefaults(defineProps<BarcodeStreamProps>(), {
  formats: () => BARCODE_READER_FORMATS,
})
const emit = defineEmits<BarcodeStreamEmits>()
defineSlots<BarcodeStreamSlots>()
</script>

<template>
  <QRcodeStream
    v-bind="props"
    @detect="emit('detect', $event)"
    @camera-on="emit('camera-on', $event)"
    @camera-settings="emit('camera-settings', $event)"
    @camera-off="emit('camera-off')"
    @error="emit('error', $event)"
  >
    <template v-if="$slots.default" #default><slot /></template>
    <template v-if="$slots.fallback" #fallback><slot name="fallback" /></template>
  </QRcodeStream>
</template>
