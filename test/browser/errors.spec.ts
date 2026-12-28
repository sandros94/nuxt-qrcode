import { fileURLToPath } from 'node:url'

import { expect, test } from '@playwright/test'
import { build } from 'vite'

test('bundles the QR core without WASM assets', async () => {
  await expectStandaloneEntry('nuxt-qrcode/core', ['encode', 'renderSVG', 'toDataURL'])
})

test('bundles the error constructors without reader, writer or PNG assets', async () => {
  await expectStandaloneEntry('nuxt-qrcode/errors', [
    'QRcodeEncodeError',
    'QRcodePngError',
    'QRcodeReaderError',
    'BarcodeWriterError',
  ])
})

async function expectStandaloneEntry(entry: string, names: string[]) {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'silent',
    build: {
      write: false,
      rolldownOptions: {
        input: fileURLToPath(import.meta.resolve(entry)),
        preserveEntrySignatures: 'strict',
      },
    },
  })

  if (!('output' in result)) throw new Error('Expected a single Vite build result.')
  expect(result.output.map((file) => file.fileName)).toEqual([expect.stringMatching(/\.js$/)])
  expect(result.output[0]).toMatchObject({ exports: expect.arrayContaining(names) })
}
