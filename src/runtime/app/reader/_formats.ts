import type { BarcodeFormat } from 'barcode-detector/pure'
import { computed, type ComputedRef } from 'vue'

import { DEFAULT_READER_FORMATS } from '../_internal/formats'
import { useQrcodeDefaults } from '../defaults'

export function useReaderFormats(props: {
  formats?: readonly BarcodeFormat[]
}): ComputedRef<readonly BarcodeFormat[]> {
  const defaults = useQrcodeDefaults()

  return computed<readonly BarcodeFormat[]>((previous) => {
    const formats = props.formats ?? defaults.formats ?? DEFAULT_READER_FORMATS

    if (
      previous &&
      previous.length === formats.length &&
      formats.every((format, index) => previous[index] === format)
    ) {
      return previous
    }

    return [...formats]
  })
}
