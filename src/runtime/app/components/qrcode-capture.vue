<script setup lang="ts">
// Ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { BarcodeFormat, DetectedBarcode } from 'barcode-detector/pure'

import type { QrcodeReaderError } from '../../errors'
import { useImageReader } from '../reader/_images'

export interface QrcodeCaptureProps {
  formats?: readonly BarcodeFormat[]
}

export interface QrcodeCaptureEmits {
  detect: [detectedCodes: DetectedBarcode[]]
  error: [error: QrcodeReaderError]
}

const props = defineProps<QrcodeCaptureProps>()
const emit = defineEmits<QrcodeCaptureEmits>()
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
