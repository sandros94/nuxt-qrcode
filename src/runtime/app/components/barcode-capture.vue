<script setup lang="ts">
import { BARCODE_READER_FORMATS } from '../_internal/formats'
import QRcodeCapture, {
  type QRcodeCaptureEmits as BarcodeCaptureEmits,
  type QRcodeCaptureProps as BarcodeCaptureProps,
} from './qrcode-capture.vue'

export type { BarcodeCaptureEmits, BarcodeCaptureProps }

const props = withDefaults(defineProps<BarcodeCaptureProps>(), {
  formats: () => BARCODE_READER_FORMATS,
})
const emit = defineEmits<BarcodeCaptureEmits>()
</script>

<template>
  <QRcodeCapture v-bind="props" @detect="emit('detect', $event)" @error="emit('error', $event)" />
</template>
