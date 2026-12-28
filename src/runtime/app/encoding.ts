import type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
import { computed, type Ref, toRef } from 'vue'

import { encode, type EncodeOptions } from '../core/encode'
import { withQRcodeDefaults, type QRcodeOptions, type RenderSVGOptions } from '../core/svg/render'
import { useQRcodeDefaults } from './defaults'

// Vue can return the previous value after a computed getter throws. Cache failures too,
// and throw on every read until a dependency changes.
export function computedResult<T>(read: (previous?: T) => T): Readonly<Ref<T>> {
  type Result = { value: T } | { error: unknown }
  const result = computed<Result>((previous) => {
    try {
      return { value: read(previous && 'value' in previous ? previous.value : undefined) }
    } catch (error) {
      return { error }
    }
  })

  return toRef(() => {
    const current = result.value
    if ('error' in current) throw current.error
    return current.value
  })
}

/** Track encoding inputs separately so a style edit can reuse the previous matrix. */
export function useMatrix(
  data: () => QrCodeGenerateData,
  {
    options,
    encoded,
  }: { options: () => QRcodeOptions; encoded?: (matrix: QrCodeGenerateResult) => void },
): { matrix: Readonly<Ref<QrCodeGenerateResult>>; style: Readonly<Ref<RenderSVGOptions>> } {
  const defaults = useQRcodeDefaults()
  const resolved = computedResult(() => {
    const { border, ecc, maskPattern, minVersion, maxVersion, boostEcc, onEncoded, ...style } =
      withQRcodeDefaults(options(), defaults.options)

    return {
      settings: { border, ecc, maskPattern, minVersion, maxVersion, boostEcc },
      onEncoded,
      style,
    }
  })

  // A listener can invalidate a computed ref even within the same SSR render.
  const result = computedResult<Encoded>((previous?: Encoded): Encoded => {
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
    matrix: toRef(() => result.value.matrix),
    style: toRef(() => resolved.value.style),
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
  if (value.length !== previous.value.length) return false
  for (let i = 0; i < value.length; i++) {
    if (value[i] !== previous.value[i]) return false
  }
  return true
}
