import { useRuntimeConfig } from 'nuxt/server'
import type { QrCodeGenerateData } from 'uqr'

import { type QrcodeOptions, renderSVG, withQrcodeDefaults } from '../../core/svg/render'

/** Apply this Nuxt app's QR defaults to a server-side render. */
export function useQrcode(data: QrCodeGenerateData, options: QrcodeOptions = {}): string {
  return renderSVG(data, withQrcodeDefaults(options, useRuntimeConfig().public.qrcode.options))
}
