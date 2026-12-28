import { readFile } from 'node:fs/promises'

import type { ZXingModuleOverrides } from 'zxing-wasm/writer'

export async function loadAsset(): Promise<ZXingModuleOverrides> {
  const asset = new URL(import.meta.resolve('zxing-wasm/writer/zxing_writer.wasm'))
  const bytes = await readFile(asset)
  return { wasmBinary: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }
}
