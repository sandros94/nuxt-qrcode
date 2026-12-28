<script setup lang="ts">
import type { DetectedBarcode } from 'barcode-detector/pure'
import { useTemplateRef, type VNode } from 'vue'

// Ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { BarcodeFormat } from '../../_internal/publication'
import type { QRcodeReaderError } from '../../errors'
import { useImageReader } from '../reader/_images'

export interface QRcodeDropZoneProps {
  formats?: readonly BarcodeFormat[]
}

export interface QRcodeDropZoneSlots {
  default?: (props: {}) => VNode[]
  fallback?: () => VNode[]
}

export interface QRcodeDropZoneEmits {
  detect: [detectedCodes: DetectedBarcode[]]
  dragover: [isDraggingOver: boolean]
  error: [error: QRcodeReaderError]
}

const props = defineProps<QRcodeDropZoneProps>()
const emit = defineEmits<QRcodeDropZoneEmits>()
defineSlots<QRcodeDropZoneSlots>()

const { isActive, readImages, onChange } = useImageReader(props, emit)
const picker = useTemplateRef<HTMLInputElement>('picker')

function chooseImages(event: MouseEvent) {
  if (!isActive.value || event.defaultPrevented || !(event.target instanceof Element)) return
  if (
    event.target.closest(
      'a, button, input, label, select, textarea, [role="button"], [contenteditable]',
    )
  )
    return

  picker.value?.click()
}

let dragDepth = 0

function enter() {
  dragDepth++
  if (dragDepth === 1) emit('dragover', true)
}

function leave() {
  if (!dragDepth) return
  dragDepth--
  if (!dragDepth) emit('dragover', false)
}

function drop({ dataTransfer }: DragEvent) {
  dragDepth = 0
  emit('dragover', false)
  if (!dataTransfer) return
  if (dataTransfer.files.length) return readImages(Array.from(dataTransfer.files))

  const urls = dataTransfer
    .getData('text/uri-list')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))

  return readImages(urls)
}
</script>

<template>
  <div
    class="qrcode-drop-zone"
    @click="chooseImages"
    @drop.prevent.stop="drop"
    @dragenter.prevent.stop="enter"
    @dragleave.prevent.stop="leave"
    @dragover.prevent.stop
  >
    <slot v-if="!isActive && $slots.fallback" name="fallback" />
    <slot v-else> Drop images here or choose images to scan </slot>
    <input
      ref="picker"
      type="file"
      accept="image/*"
      aria-label="Choose images to scan for barcodes"
      multiple
      @click.stop
      @change="onChange"
    />
  </div>
</template>

<style scoped>
.qrcode-drop-zone:focus-within {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.qrcode-drop-zone > input {
  position: absolute;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
}
</style>
