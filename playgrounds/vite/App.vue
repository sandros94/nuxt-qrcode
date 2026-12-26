<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'
import {
  Qrcode,
  QrcodeCapture,
  QrcodeDropZone,
  QrcodeStream,
  useQrcode,
  type DetectedBarcode,
} from 'nuxt-qrcode/vue'
import { ref } from 'vue'

import { ticket } from './template'

const text = ref('Ticket 720')
const svg = useQrcode(text, { template: ticket })
const scanning = ref(false)
const status = ref('')
function showCodes(codes: DetectedBarcode[]) {
  status.value = codes.map((code) => code.rawValue).join(', ') || 'No barcode found.'
}

function showError(error: Error) {
  status.value = error.message
  scanning.value = false
}
</script>

<template>
  <main>
    <h1>Entry ticket</h1>
    <label>Ticket number <input v-model="text" maxlength="100" /></label>
    <Qrcode :value="text" :template="ticket" width="240" />
    <a :href="toDataURL(svg)" download="ticket.svg">Download SVG</a>
    <h2>Read a ticket</h2>
    <QrcodeCapture :formats="['qr_code', 'code_128']" @detect="showCodes" @error="showError" />
    <QrcodeDropZone @detect="showCodes" @error="showError" />
    <button type="button" @click="scanning = !scanning">
      {{ scanning ? 'Stop camera' : 'Start camera' }}
    </button>
    <QrcodeStream v-if="scanning" @detect="showCodes" @error="showError" />
    <output>{{ status }}</output>
  </main>
</template>

<style>
main {
  font: 1rem system-ui;
  max-width: 32rem;
  margin: auto;
  display: grid;
  gap: 1rem;
  overflow-wrap: anywhere;
}
.qrcode-drop-zone {
  border: 1px dashed;
  padding: 2rem;
  cursor: pointer;
}
</style>
