<script setup lang="ts">
import type { QRcodeReaderError } from 'nuxt-qrcode/errors'
import { BARCODE_READER_FORMATS, type DetectedBarcode } from 'nuxt-qrcode/reader'

import { useScanHistory } from '~/composables/useScanHistory'

const formats = ['qr_code', ...BARCODE_READER_FORMATS] as const
const { entries, notice, pickerKey, record, clear } = useScanHistory()
const isScanning = ref(false)

function toggleCamera() {
  notice.value = ''
  isScanning.value = !isScanning.value
}

function readImage(codes: DetectedBarcode[]) {
  if (codes.length) record(codes)
  else notice.value = 'No code found. Try a clearer image.'
}

function showError({ code }: QRcodeReaderError, source: 'camera' | 'image') {
  if (source === 'camera') isScanning.value = false

  if (code === 'DETECTOR_LOAD_FAILED') {
    notice.value = 'Couldn’t load the scanner. Check your connection and try again.'
  } else if (code === 'CAMERA_ACCESS_DENIED') {
    notice.value = 'Allow camera access in your browser settings or choose an image.'
  } else {
    notice.value =
      source === 'camera'
        ? 'Couldn’t use the camera. Try again or choose an image.'
        : 'Couldn’t read this image. Try another file.'
  }
}
</script>

<template>
  <div class="grid min-w-0 gap-4" @dragover.prevent @drop.capture.prevent.stop>
    <UButton
      class="justify-self-start"
      icon="i-lucide-camera"
      :label="isScanning ? 'Stop camera' : 'Start camera'"
      @click="toggleCamera"
    />
    <QRcodeStream
      v-if="isScanning"
      :formats="formats"
      class="aspect-video"
      @detect="record"
      @error="showError($event, 'camera')"
    />
    <QRcodeCapture
      v-show="!isScanning"
      :key="pickerKey"
      :formats="formats"
      aria-label="Choose an image"
      class="min-w-0 max-w-full file:me-3 file:cursor-pointer file:rounded-md file:bg-elevated file:px-3 file:py-2 file:text-highlighted"
      @detect="readImage"
      @error="showError($event, 'image')"
    />
    <ScanHistory :entries="entries" :notice="notice" @clear="clear" />
  </div>
</template>
