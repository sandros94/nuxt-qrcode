<script setup lang="ts">
import { BARCODE_READER_FORMATS } from '../_internal/formats'
import QRcodeDropZone, {
  type QRcodeDropZoneEmits as BarcodeDropZoneEmits,
  type QRcodeDropZoneProps as BarcodeDropZoneProps,
  type QRcodeDropZoneSlots as BarcodeDropZoneSlots,
} from './qrcode-drop-zone.vue'

export type { BarcodeDropZoneEmits, BarcodeDropZoneProps, BarcodeDropZoneSlots }

const props = withDefaults(defineProps<BarcodeDropZoneProps>(), {
  formats: () => BARCODE_READER_FORMATS,
})
const emit = defineEmits<BarcodeDropZoneEmits>()
defineSlots<BarcodeDropZoneSlots>()
</script>

<template>
  <QRcodeDropZone
    v-bind="props"
    @detect="emit('detect', $event)"
    @dragover="emit('dragover', $event)"
    @error="emit('error', $event)"
  >
    <template v-if="$slots.default" #default><slot /></template>
    <template v-if="$slots.fallback" #fallback><slot name="fallback" /></template>
  </QRcodeDropZone>
</template>
