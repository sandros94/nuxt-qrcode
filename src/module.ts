import { readFile } from 'node:fs/promises'

import {
  addComponent,
  addComponentsDir,
  addImportsDir,
  addPlugin,
  addServerImportsDir,
  addVitePlugin,
  createResolver,
  defineNuxtModule,
  hasNuxtModule,
} from '@nuxt/kit'

import type { BarcodeFormat } from './runtime/_internal/publication'
import { DEFAULT_READER_FORMATS } from './runtime/app/_internal/formats'
import { mergeStyle } from './runtime/core/style'
import type { QRcodeSettings } from './runtime/core/svg/render'

export type { QRcodeAppConfig } from './runtime/config'

export type * from './runtime/types'
export type * from './runtime/legacy'

export interface ModuleOptions {
  /** Register components globally rather than importing them on demand. */
  global?: boolean
  reader?: {
    /** Default formats for the QR readers. Barcode readers use their own preset. Defaults to `['qr_code']`. */
    formats?: BarcodeFormat[]
  }
  /** Serializable defaults shared by Vue and Nitro. */
  options?: QRcodeSettings & {
    disableNuxtUiIntegration?: boolean
  }
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-qrcode',
    configKey: 'qrcode',
    compatibility: {
      nuxt: '>=4.6.0',
    },
  },
  setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)
    nuxt.options.alias['#qrcode'] = resolver.resolve('./runtime')

    // Nitro doesn't trace the WASM file. Bundle it only when the server imports the writer.
    nuxt.options.nitro.virtual ??= {}
    const writer = '#nuxt-qrcode-writer'
    nuxt.options.nitro.virtual[writer] = writerAsset
    addVitePlugin(
      {
        name: 'nuxt-qrcode:server-writer',
        enforce: 'pre',
        resolveId(id) {
          return id === writer ? { id, external: !nuxt.options.dev } : null
        },
        load(id) {
          return id === writer ? writerAsset() : null
        },
      },
      { client: false },
    )

    const config = nuxt.options.runtimeConfig.public.qrcode
    const formats = config?.reader?.formats ?? options.reader?.formats
    const { disableNuxtUiIntegration, ...defaults } = mergeStyle<
      NonNullable<ModuleOptions['options']>
    >(config?.options ?? {}, options.options ?? {})

    if (!disableNuxtUiIntegration && (hasNuxtModule('@nuxt/ui') || hasNuxtModule('@nuxt/ui-pro'))) {
      defaults.foreground ??= 'var(--ui-text-highlighted, #000000)'
      defaults.background ??= 'var(--ui-bg, #FFFFFF)'
    }

    nuxt.options.runtimeConfig.public.qrcode = {
      reader: { formats: formats ?? [...DEFAULT_READER_FORMATS] },
      options: defaults,
    }

    addPlugin(resolver.resolve('./runtime/plugin'))
    addImportsDir(resolver.resolve('./runtime/app/composables'))
    addServerImportsDir(resolver.resolve('./runtime/server/utils'))

    // Nuxt infers Qrcode from the filename. Register both spellings against the same SFC.
    const components = {
      QRcode: 'qrcode',
      QRcodeCapture: 'qrcode-capture',
      QRcodeDropZone: 'qrcode-drop-zone',
      QRcodeStream: 'qrcode-stream',
    }
    for (const [name, file] of Object.entries(components)) {
      const filePath = resolver.resolve(`./runtime/app/components/${file}.vue`)
      addComponent({ name, filePath, global: options.global })
      addComponent({
        name: name.replace('QRcode', 'Qrcode'),
        filePath,
        global: options.global,
        meta: { description: `@deprecated Use ${name} instead.` },
      })
    }
    addComponentsDir({
      path: resolver.resolve('./runtime/app/components'),
      pattern: 'barcode-*.vue',
      global: options.global,
      watch: false,
    })
  },
})

async function writerAsset(): Promise<string> {
  const asset = new URL(import.meta.resolve('zxing-wasm/writer/zxing_writer.wasm'))
  const base64 = await readFile(asset, 'base64')
  return `export const loadAsset = () => ({ wasmBinary: Uint8Array.from(atob('${base64}'), c => c.charCodeAt(0)).buffer })`
}

declare module '@nuxt/schema' {
  interface PublicRuntimeConfig {
    qrcode: {
      reader: Required<NonNullable<ModuleOptions['reader']>>
      options: QRcodeSettings
    }
  }
}
