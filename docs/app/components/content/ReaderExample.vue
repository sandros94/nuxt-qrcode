<script setup lang="ts">
import type { QRcodeReaderError } from 'nuxt-qrcode/errors'
import type { DetectedBarcode } from 'nuxt-qrcode/reader'

import { useScanHistory } from '~/composables/useScanHistory'

const props = defineProps<{ mode: 'camera' | 'file' | 'drop' }>()
const { entries, notice, pickerKey, record, clear } = useScanHistory()
const scanning = ref(false)

function stopCamera() {
  scanning.value = false
}

if (props.mode === 'camera') {
  const quickScanOpen = inject<Ref<boolean>>('quickScanOpen')
  if (quickScanOpen) watch(quickScanOpen, stopCamera)
  onMounted(() => window.addEventListener('pagehide', stopCamera))
  onBeforeUnmount(() => window.removeEventListener('pagehide', stopCamera))
}

function show(codes: DetectedBarcode[]) {
  stopCamera()
  if (codes.length) record(codes)
  else notice.value = 'No QR code found. Try a clearer image.'
}

function failed({ code }: QRcodeReaderError) {
  stopCamera()

  if (code === 'DETECTOR_LOAD_FAILED') {
    notice.value = 'Could not load the reader. Check your connection and try again.'
  } else if (code === 'CAMERA_ACCESS_DENIED') {
    notice.value = 'Allow camera access in your browser settings or choose a saved image below.'
  } else {
    notice.value =
      props.mode === 'camera'
        ? 'Could not scan. Restart the camera or choose a saved image below.'
        : 'Could not read the image. Try a different file.'
  }
}

function acceptFilesOnly(event: DragEvent) {
  if (event.dataTransfer?.files.length) return
  event.preventDefault()
  event.stopPropagation()
  notice.value = 'Drop an image file from your device, not a link.'
}
</script>

<template>
  <section
    class="not-prose my-5 grid gap-4 rounded-xl border border-default p-5"
    aria-label="Local QR reader"
  >
    <p class="text-sm text-muted">Images and scan results stay on this device.</p>
    <template v-if="mode === 'camera'">
      <UButton
        class="justify-self-start"
        icon="i-lucide-camera"
        :label="scanning ? 'Stop camera' : 'Start camera'"
        @click="
          notice = '';
          scanning = !scanning
        "
      />
      <QRcodeStream v-if="scanning" class="aspect-video" @detect="show" @error="failed" />
    </template>
    <QRcodeCapture
      v-else-if="mode === 'file'"
      :key="pickerKey"
      class="min-w-0 max-w-full file:me-3 file:cursor-pointer file:rounded-md file:bg-primary file:px-3 file:py-2 file:text-inverted"
      @detect="show"
      @error="failed"
    />
    <div v-else @drop.capture="acceptFilesOnly">
      <QRcodeDropZone
        :key="pickerKey"
        class="cursor-pointer rounded-lg border border-dashed border-accented p-8 text-center"
        @detect="show"
        @error="failed"
      >
        Drop an image here or choose a file
      </QRcodeDropZone>
    </div>
    <ScanHistory :entries="entries" :notice="notice" @clear="clear" />
  </section>
</template>
