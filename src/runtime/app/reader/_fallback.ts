import {
  BarcodeDetector,
  type BarcodeFormat,
  prepareZXingModule,
  purgeZXingModule,
} from 'barcode-detector/pure'
import wasmURL from 'zxing-wasm/reader/zxing_reader.wasm?url'

const overrides = { locateFile: () => wasmURL }

export async function loadDetector(formats: readonly BarcodeFormat[]): Promise<BarcodeDetector> {
  try {
    await prepareZXingModule({ overrides, fireImmediately: true })
  } catch (cause) {
    // ZXing caches rejected initialization promises too.
    purgeZXingModule()
    throw cause
  }
  return new BarcodeDetector({ formats: [...formats] })
}
