import { BARCODE_READER_FORMATS } from '../_internal/formats'
import {
  type ReaderControls as BarcodeReader,
  type ReaderOptions as UseBarcodeReadOptions,
  useReaderControls,
} from '../reader/_controls'

export type { BarcodeReader, UseBarcodeReadOptions }

/** Configure camera and tracking controls with per-format overrides for `BARCODE_READER_FORMATS`. */
export function useBarcodeRead(options: UseBarcodeReadOptions = {}): BarcodeReader {
  return useReaderControls(options, { defaultFormats: BARCODE_READER_FORMATS })
}
