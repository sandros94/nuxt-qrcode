<script setup lang="ts">
import type { DetectedBarcode } from 'barcode-detector/pure'

// Ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { BarcodeFormat } from '../../_internal/publication'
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
    multiple
    @change="onChange"
  />
</template>
