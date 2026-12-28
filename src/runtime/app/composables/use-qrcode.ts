import type { QrCodeGenerateData } from 'uqr'
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  type MaybeRef,
  proxyRefs,
  toValue,
} from 'vue'

import { type QRcodeOptions, renderSVG } from '../../core/svg/render'
import { useMatrix } from '../encoding'

export type UseQRcodeOptions = { [K in keyof QRcodeOptions]: MaybeRef<QRcodeOptions[K]> }

/** React to changes in the payload, options, or individual option refs. */
export function useQRcode(
  data: MaybeRefOrGetter<QrCodeGenerateData>,
  options: MaybeRefOrGetter<UseQRcodeOptions> = {},
): ComputedRef<string> {
  const { matrix, style } = useMatrix(
    () => toValue(data),
    () => proxyRefs({ ...toValue(options) }),
  )

  return computed(() => renderSVG(matrix.value, style.value))
}

export {
  /** @deprecated Use useQRcode instead. */
  useQRcode as useQrcode,
}
