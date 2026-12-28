import type { BarcodeFormat } from 'barcode-detector/pure'
import { hasInjectionContext, inject, type InjectionKey } from 'vue'

import type { QRcodeOptions } from '../core/svg/render'

export interface QRcodeDefaults {
  options?: QRcodeOptions
  formats?: readonly BarcodeFormat[]
}

export const qrcodeDefaults: InjectionKey<QRcodeDefaults> = Symbol('nuxt-qrcode')

export function useQRcodeDefaults(): QRcodeDefaults {
  return hasInjectionContext() ? inject(qrcodeDefaults, {}) : {}
}
