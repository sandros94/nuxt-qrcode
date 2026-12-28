<script setup lang="ts">
// Ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { BarcodeFormat, DetectedBarcode } from 'barcode-detector/pure'

import type { QRcodeReaderError } from '../../errors'
import { useImageReader } from '../reader/_images'

export interface QRcodeCaptureProps {
  formats?: readonly BarcodeFormat[]
}

export interface QRcodeCaptureEmits {
  detect: [detectedCodes: DetectedBarcode[]]
  error: [error: QRcodeReaderError]
}

const props = defineProps<QRcodeCaptureProps>()
const emit = defineEmits<QRcodeCaptureEmits>()
const { onChange } = useImageReader(props, emit)
</script>

<template>
  <input
    type="file"
    name="image"
    aria-label="Choose images to scan for barcodes"
    accept="image/*"
    capture="environment"
    multiple
    @change="onChange"
  />
</template>
