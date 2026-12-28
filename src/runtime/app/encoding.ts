import type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
import { computed, type ComputedRef } from 'vue'

import { encode, type EncodeOptions } from '../core/encode'
import { withQRcodeDefaults, type QRcodeOptions, type RenderSVGOptions } from '../core/svg/render'
import { useQRcodeDefaults } from './defaults'

/** Track encoding inputs separately so a style edit can reuse the previous matrix. */
export function useMatrix(
  data: () => QrCodeGenerateData,
  {
    options,
    encoded,
  }: { options: () => QRcodeOptions; encoded?: (matrix: QrCodeGenerateResult) => void },
): { matrix: ComputedRef<QrCodeGenerateResult>; style: ComputedRef<RenderSVGOptions> } {
  const defaults = useQRcodeDefaults()
  const resolved = computed(() => {
    const { border, ecc, maskPattern, minVersion, maxVersion, boostEcc, onEncoded, ...style } =
      withQRcodeDefaults(options(), defaults.options)

    return {
      settings: { border, ecc, maskPattern, minVersion, maxVersion, boostEcc },
      onEncoded,
      style,
    }
  })

  // A listener can invalidate a computed ref even within the same SSR render.
  const result = computed((previous?: Encoded): Encoded => {
    const value = data()
    const { settings, onEncoded } = resolved.value
    if (previous && matches(previous, { value, settings })) return previous

    const matrix = encode(value, settings)
    const snapshot = typeof value === 'string' ? value : value.slice()
    onEncoded?.(matrix)
    encoded?.(matrix)
    return { value: snapshot, settings, matrix }
  })

  return {
    matrix: computed(() => result.value.matrix),
    style: computed(() => resolved.value.style),
  }
}

interface EncodingInputs {
  value: QrCodeGenerateData
  settings: Omit<EncodeOptions, 'onEncoded'>
}

interface Encoded extends EncodingInputs {
  matrix: QrCodeGenerateResult
}

function matches(previous: EncodingInputs, { value, settings }: EncodingInputs): boolean {
  let key: keyof typeof settings
  for (key in settings) {
    if (settings[key] !== previous.settings[key]) return false
  }

  if (typeof value === 'string' || typeof previous.value === 'string')
    return value === previous.value
  return (
    value.length === previous.value.length && value.every((byte, i) => byte === previous.value[i])
  )
}
