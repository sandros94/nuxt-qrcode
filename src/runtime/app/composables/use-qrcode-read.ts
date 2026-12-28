import { DEFAULT_READER_FORMATS } from '../_internal/formats'
import { useQRcodeDefaults } from '../defaults'
import {
  type ReaderControls as QRcodeReader,
  type ReaderOptions as UseQRcodeReadOptions,
  useReaderControls,
} from '../reader/_controls'

export type { BarcodeFormats } from '../reader/_controls'
export type { QRcodeReader, UseQRcodeReadOptions }

/** Configure format, tracking and camera controls without requesting camera permission. */
export function useQRcodeRead(options: UseQRcodeReadOptions = {}): QRcodeReader {
  const defaults = useQRcodeDefaults()

  return useReaderControls(options, {
    defaultFormats: () => defaults.formats ?? DEFAULT_READER_FORMATS,
  })
}

export {
  /** @deprecated Use useQRcodeRead instead. */
  useQRcodeRead as useQrcodeRead,
}
