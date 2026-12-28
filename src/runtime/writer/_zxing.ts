import { prepareZXingModule, purgeZXingModule, writeBarcode } from 'zxing-wasm/writer'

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
  const overrides = await loadAsset()
  try {
    await prepareZXingModule({ overrides, fireImmediately: true })
  } catch (cause) {
    // Clear ZXing's cached rejection as well as our own before the next write.
    purgeZXingModule()
    throw cause
  }
}
