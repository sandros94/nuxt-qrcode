import type { App } from 'vue'

import { qrcodeDefaults, type QrcodeDefaults } from './app/defaults'

export { default as Qrcode } from './app/components/qrcode.vue'
export { default as QrcodeCapture } from './app/components/qrcode-capture.vue'
export { default as QrcodeDropZone } from './app/components/qrcode-drop-zone.vue'
export { default as QrcodeStream } from './app/components/qrcode-stream.vue'
export { useQrcode, type UseQrcodeOptions } from './app/composables/use-qrcode'
export { useQrcodeRead } from './app/composables/use-qrcode-read'
export type { QrcodeDefaults } from './app/defaults'
export type { CameraCapabilities } from './app/reader/_camera'
export type { Track } from './app/reader/_scanner'
export type * from './types.js'

/** Optional app-level defaults for Vue apps outside Nuxt. */
export function installQrcode(app: App, defaults: QrcodeDefaults = {}): void {
  app.provide(qrcodeDefaults, defaults)
}
