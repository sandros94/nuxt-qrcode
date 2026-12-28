/// <reference types="vite/client" />
import type { ZXingModuleOverrides } from 'zxing-wasm/writer'
import wasmURL from 'zxing-wasm/writer/zxing_writer.wasm?url'

export function loadAsset(): Promise<ZXingModuleOverrides> {
  return Promise.resolve({ locateFile: () => wasmURL })
}
