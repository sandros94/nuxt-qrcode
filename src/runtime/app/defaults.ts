import type { BarcodeFormat } from 'barcode-detector/pure'
import { hasInjectionContext, inject, type InjectionKey } from 'vue'

import type { QrcodeSettings } from '../core/svg/render'

export interface QrcodeDefaults {
  options?: QrcodeSettings
  formats?: readonly BarcodeFormat[]
}

export const qrcodeDefaults: InjectionKey<QrcodeDefaults> = Symbol('nuxt-qrcode')

export function useQrcodeDefaults(): QrcodeDefaults {
  return hasInjectionContext() ? inject(qrcodeDefaults, {}) : {}
}
