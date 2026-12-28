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

type ReactiveParts<T> = T extends object ? { [P in keyof T]: MaybeRef<T[P]> } : T

export type UseQRcodeOptions = {
  [K in keyof QRcodeOptions]: MaybeRef<
    K extends 'variant' | 'radius' ? ReactiveParts<QRcodeOptions[K]> : QRcodeOptions[K]
  >
}

/** React to changes in the payload, options, or individual option refs. */
export function useQRcode(
  data: MaybeRefOrGetter<QrCodeGenerateData>,
  options: MaybeRefOrGetter<UseQRcodeOptions> = {},
): ComputedRef<string> {
  const { matrix, style } = useMatrix(() => toValue(data), {
    options: () => {
      const { variant, radius, ...rest } = proxyRefs({ ...toValue(options) })
      return {
        ...rest,
        variant: typeof variant === 'object' ? proxyRefs({ ...variant }) : variant,
        radius: typeof radius === 'object' ? proxyRefs({ ...radius }) : radius,
      }
    },
  })

  return computed(() => renderSVG(matrix.value, style.value))
}

export {
  /** @deprecated Use useQRcode instead. */
  useQRcode as useQrcode,
}
