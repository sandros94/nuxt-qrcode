import type { QrCodeGenerateData } from 'uqr'
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  type MaybeRef,
  proxyRefs,
  toValue,
} from 'vue'

import { type QrcodeOptions, renderSVG } from '../../core/svg/render'
import { useMatrix } from '../encoding'

export type UseQrcodeOptions = { [K in keyof QrcodeOptions]: MaybeRef<QrcodeOptions[K]> }

/** React to changes in the payload, options, or individual option refs. */
export function useQrcode(
  data: MaybeRefOrGetter<QrCodeGenerateData>,
  options: MaybeRefOrGetter<UseQrcodeOptions> = {},
): ComputedRef<string> {
  const { matrix, style } = useMatrix(
    () => toValue(data),
    () => proxyRefs({ ...toValue(options) }),
  )

  return computed(() => renderSVG(matrix.value, style.value))
}
