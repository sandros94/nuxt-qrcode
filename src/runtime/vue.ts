import type { App } from 'vue'

import { qrcodeDefaults, type QRcodeDefaults } from './app/defaults'

export { default as BarcodeCapture } from './app/components/barcode-capture.vue'
export { default as BarcodeDropZone } from './app/components/barcode-drop-zone.vue'
export { default as BarcodeStream } from './app/components/barcode-stream.vue'
export { useBarcodeRead } from './app/composables/use-barcode-read'
export { default as QRcode } from './app/components/qrcode.vue'
export { default as QRcodeCapture } from './app/components/qrcode-capture.vue'
export { default as QRcodeDropZone } from './app/components/qrcode-drop-zone.vue'
export { default as QRcodeStream } from './app/components/qrcode-stream.vue'
export { useQRcode, type UseQRcodeOptions } from './app/composables/use-qrcode'
export { useQRcodeRead } from './app/composables/use-qrcode-read'
export type { QRcodeDefaults } from './app/defaults'
export type { CameraCapabilities } from './app/reader/_camera'
export type { Track } from './app/reader/_scanner'
export type * from './types.js'

/** Optional app-level defaults for Vue apps outside Nuxt. */
export function installQRcode(app: App, defaults: QRcodeDefaults = {}): void {
  app.provide(qrcodeDefaults, defaults)
}
