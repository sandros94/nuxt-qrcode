import { prepareZXingModule, writeBarcode } from 'zxing-wasm/writer'

import { loadAsset } from '#nuxt-qrcode-writer'

let ready: Promise<void> | undefined

export async function loadWriter(): Promise<typeof writeBarcode> {
  ready ??= prepare().catch((cause: unknown) => {
    ready = undefined
    throw cause
  })
  await ready
  return writeBarcode
}

async function prepare(): Promise<void> {
  await prepareZXingModule({ overrides: await loadAsset(), fireImmediately: true })
}
