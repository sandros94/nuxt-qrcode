<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'
import { toPNG } from 'nuxt-qrcode/png'
import {
  BarcodeCapture,
  QRcode,
  QRcodeCapture,
  QRcodeDropZone,
  QRcodeStream,
  useQRcode,
  type DetectedBarcode,
} from 'nuxt-qrcode/vue'
import { writeBarcode } from 'nuxt-qrcode/writer'
import { ref, watch } from 'vue'

import { ticket } from './template'

const text = ref('Ticket 720')
const svg = useQRcode(text, { template: ticket })
const scanning = ref(false)
const status = ref('')
const barcode = ref('')
watch(text, () => {
  barcode.value = ''
})

async function downloadPNG() {
  status.value = ''
  try {
    const bytes = await toPNG(svg.value)
    const link = document.createElement('a')
    link.download = 'ticket.png'
    link.href = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Could not download the PNG.'
  }
}

async function writeTicket() {
  const value = text.value
  try {
    const result = await writeBarcode(value, { format: 'code_128' })
    if (text.value === value) barcode.value = toDataURL(result)
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Could not write this ticket.'
  }
}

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
    <QRcode :value="text" :template="ticket" width="240" />
    <a :href="toDataURL(svg)" download="ticket.svg">Download SVG</a>
    <button type="button" @click="downloadPNG">Download PNG</button>
    <button type="button" @click="writeTicket">Write barcode</button>
    <img v-if="barcode" :src="barcode" alt="Code 128 ticket" style="max-width: 100%" />
    <h2>Read a ticket</h2>
    <QRcodeCapture :formats="['qr_code', 'code_128']" @detect="showCodes" @error="showError" />
    <QRcodeDropZone @detect="showCodes" @error="showError" />
    <label
      >Read a barcode
      <BarcodeCapture aria-label="Read a barcode" @detect="showCodes" @error="showError"
    /></label>
    <button type="button" @click="scanning = !scanning">
      {{ scanning ? 'Stop camera' : 'Start camera' }}
    </button>
    <QRcodeStream v-if="scanning" @detect="showCodes" @error="showError" />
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
