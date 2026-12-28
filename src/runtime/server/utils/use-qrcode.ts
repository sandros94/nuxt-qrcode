import { useRuntimeConfig } from 'nuxt/server'
import type { QrCodeGenerateData } from 'uqr'

import { type QRcodeOptions, renderSVG, withQRcodeDefaults } from '../../core/svg/render'

/** Apply this Nuxt app's QR defaults to a server-side render. */
export function useQRcode(data: QrCodeGenerateData, options: QRcodeOptions = {}): string {
  return renderSVG(data, withQRcodeDefaults(options, useRuntimeConfig().public.qrcode.options))
}

export {
  /** @deprecated Use useQRcode instead. */
  useQRcode as useQrcode,
}
