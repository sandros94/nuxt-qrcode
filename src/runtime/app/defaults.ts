import type { BarcodeFormat } from 'barcode-detector/pure'
import { hasInjectionContext, inject, type InjectionKey } from 'vue'

import type { QRcodeSettings } from '../core/svg/render'

export interface QRcodeDefaults {
  options?: QRcodeSettings
  formats?: readonly BarcodeFormat[]
}

export const qrcodeDefaults: InjectionKey<QRcodeDefaults> = Symbol('nuxt-qrcode')

export function useQRcodeDefaults(): QRcodeDefaults {
  return hasInjectionContext() ? inject(qrcodeDefaults, {}) : {}
}
