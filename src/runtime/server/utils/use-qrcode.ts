import { useAppConfig, useRuntimeConfig } from 'nuxt/server'
import type { QrCodeGenerateData } from 'uqr'

import { resolveDefaults } from '../../config'
import { type QRcodeOptions, renderSVG, withQRcodeDefaults } from '../../core/svg/render'

/** Apply this Nuxt app's QR defaults to a server-side render. */
export function useQRcode(data: QrCodeGenerateData, options: QRcodeOptions = {}): string {
  const defaults = resolveDefaults(useRuntimeConfig().public.qrcode.options, useAppConfig().qrcode)
  return renderSVG(data, withQRcodeDefaults(options, defaults))
}

export {
  /** @deprecated Use useQRcode instead. */
  useQRcode as useQrcode,
}
