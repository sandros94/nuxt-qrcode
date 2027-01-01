<script setup lang="ts">
import type { QRcodeReaderError } from 'nuxt-qrcode/errors'
import {
  BARCODE_READER_FORMATS,
  type BarcodeFormat,
  type DetectedBarcode,
} from 'nuxt-qrcode/reader'
import type { CameraConstraints, CameraState } from 'nuxt-qrcode/vue'

const selection = ref<'default' | 'publications' | BarcodeFormat>('default')
const formats = computed<readonly BarcodeFormat[]>(() => {
  if (selection.value === 'default') return ['qr_code', ...BARCODE_READER_FORMATS]
  if (selection.value === 'publications') return ['isbn', 'ismn']
  return [selection.value]
})
const area = ref<'preview' | 'frame'>('preview')
const interval = ref<number | ''>('')
const { cameras, refreshCameras, trackOptions } = useQRcodeRead()
const overlay = ref(0)
const camera = shallowRef<CameraState>()
const constraints = ref<CameraConstraints>({ facingMode: 'environment' })
const torch = ref(false)

function switchCamera(event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) return
  constraints.value = { deviceId: { exact: event.target.value } }
  torch.value = false
}

const { entries, notice, pickerKey, record, clear } = useScanHistory({ limit: 50 })
const isScanning = ref(false)

function toggleCamera() {
  notice.value = ''
  isScanning.value = !isScanning.value
  torch.value = false
  constraints.value = { facingMode: 'environment' }
}

function readImage(codes: DetectedBarcode[]) {
  if (codes.length) record(codes)
  else notice.value = 'No code found. Try a clearer image.'
}

function showError({ code }: QRcodeReaderError, source: 'camera' | 'image') {
  if (source === 'camera' && camera.value && code === 'CAMERA_CONSTRAINTS_UNSATISFIED') {
    notice.value =
      'The camera couldn’t apply those settings. Check the reported values and try another setting.'
    return
  }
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
    <label class="text-sm"
      >Scan for
      <select v-model="selection">
        <option value="default">QR codes and barcodes</option>
        <option value="qr_code">QR codes only</option>
        <option value="isbn">ISBN only (books)</option>
        <option value="ismn">ISMN only (notated music)</option>
        <option value="publications">ISBN and ISMN</option>
        <option value="ean_13">All EAN-13 products</option>
        <option value="ean_8">EAN-8</option>
        <option value="upc_a">UPC-A</option>
        <option value="upc_e">UPC-E</option>
        <option value="code_128">Code 128</option>
      </select>
    </label>
    <UButton
      class="justify-self-start"
      icon="i-lucide-camera"
      :label="isScanning ? 'Stop camera' : 'Start camera'"
      @click="toggleCamera"
    />
    <QRcodeStream
      v-if="isScanning"
      :formats="formats"
      :scan-area="area"
      :scan-interval="interval === '' ? undefined : interval"
      :track="trackOptions[overlay]?.value"
      :constraints="constraints"
      :torch="torch"
      class="aspect-video min-w-0"
      @camera-on="refreshCameras"
      @camera-settings="camera = $event"
      @camera-off="camera = undefined"
      @detect="record"
      @error="showError($event, 'camera')"
    />
    <details v-if="isScanning" class="min-w-0 text-sm">
      <summary class="cursor-pointer font-medium">Scanner settings</summary>
      <div class="mt-3 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        <label
          >Scan area
          <select v-model="area">
            <option value="preview">Visible preview</option>
            <option value="frame">Full frame, including hidden edges</option>
          </select>
        </label>
        <label
          >Scan interval (ms)
          <input
            v-model.number="interval"
            type="number"
            min="0"
            step="any"
            placeholder="Automatic"
          />
        </label>
        <label
          >Tracking
          <select v-model="overlay">
            <option v-for="(choice, index) in trackOptions" :key="index" :value="index">
              {{ choice.label }}
            </option>
          </select>
        </label>
        <label v-if="cameras.length > 1"
          >Camera
          <select :value="camera?.settings.deviceId" @change="switchCamera">
            <option
              v-for="(device, index) in cameras"
              :key="device.deviceId"
              :value="device.deviceId"
            >
              {{ device.label || `Camera ${index + 1}` }}
            </option>
          </select>
        </label>
        <CameraControls v-if="camera" v-model="constraints" v-model:torch="torch" :state="camera" />
      </div>
      <p class="mt-3 text-muted">
        Leave the interval blank for automatic scanning or use 0 for every available frame. The
        camera may report different values than you requested.
      </p>
    </details>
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
    <p v-if="entries.length" class="text-xs text-muted">
      Only the 50 most recent distinct results stay here. Check the printed value before using a
      scan, especially if the label is damaged.
    </p>
  </div>
</template>

<style scoped>
:deep(select),
:deep(input[type='number']) {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  border: 1px solid var(--ui-border-accented);
  border-radius: var(--ui-radius);
  background: var(--ui-bg);
  padding: 0.5rem;
}
</style>
