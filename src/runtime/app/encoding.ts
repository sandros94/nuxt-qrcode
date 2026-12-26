import type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
import { computed, type ComputedRef } from 'vue'

import { encode, type EncodeOptions } from '../core/encode'
import { withQrcodeDefaults, type QrcodeOptions, type RenderSVGOptions } from '../core/svg/render'
import { useQrcodeDefaults } from './defaults'

/** Track encoding inputs separately so a style edit can reuse the previous matrix. */
export function useMatrix(
  data: () => QrCodeGenerateData,
  options: () => QrcodeOptions,
): { matrix: ComputedRef<QrCodeGenerateResult>; style: ComputedRef<RenderSVGOptions> } {
  const defaults = useQrcodeDefaults()
  const resolved = computed(() => {
    const { border, ecc, maskPattern, minVersion, maxVersion, boostEcc, onEncoded, ...style } =
      withQrcodeDefaults(options(), defaults.options)

    return {
      settings: { border, ecc, maskPattern, minVersion, maxVersion, boostEcc, onEncoded },
      style,
    }
  })

  const settings = computed((previous?: EncodeOptions): EncodeOptions => {
    const next = resolved.value.settings
    if (!previous) return next

    let key: keyof EncodeOptions
    for (key in next) {
      if (next[key] !== previous[key]) return next
    }

    return previous
  })

  return {
    matrix: computed(() => encode(data(), settings.value)),
    style: computed(() => resolved.value.style),
  }
}
