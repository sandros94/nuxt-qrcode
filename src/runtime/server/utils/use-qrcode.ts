import { defu } from 'defu'
import type { QrCodeGenerateData } from 'uqr'

import { useRuntimeConfig } from '#imports'
import type { RenderSVGOptions } from '#qrcode/utils/qrcode/svg/render'
import { renderSVG, renderSVGBase64 } from '#qrcode/utils/qrcode/svg/render'

export function useQrcode(
  data: QrCodeGenerateData,
  options: RenderSVGOptions & {
    toBase64?: boolean
  } = {},
) {
  const { toBase64, ...opts } = options
  const _options = defu(opts, (useRuntimeConfig().public.qrcode as any).options) as RenderSVGOptions

  if (toBase64) {
    return renderSVGBase64(data, _options)
  } else {
    return renderSVG(data, _options)
  }
}
