import {
  addComponentsDir,
  addImportsDir,
  addPlugin,
  addServerImportsDir,
  createResolver,
  defineNuxtModule,
  hasNuxtModule,
} from '@nuxt/kit'
import type { BarcodeFormat } from 'barcode-detector/pure'

import { DEFAULT_READER_FORMATS } from './runtime/app/_internal/formats'
import type { RenderSVGOptions as QrcodeSettings } from './runtime/utils/qrcode/svg/render'

export type * from './runtime/types'

export interface ModuleOptions {
  /** Register components globally rather than importing them on demand. */
  global?: boolean
  reader?: {
    /** Formats to scan when a reader doesn't specify its own. Defaults to `['qr_code']`. */
    formats?: BarcodeFormat[]
  }
  /** Serializable defaults shared by Vue and Nitro. */
  options?: QrcodeSettings & {
    disableNuxtUiIntegration?: boolean
  }
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-qrcode',
    configKey: 'qrcode',
  },
  setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)
    nuxt.options.alias['#qrcode'] = resolver.resolve('./runtime')

    const config = nuxt.options.runtimeConfig.public.qrcode
    const formats = config?.reader?.formats ?? options.reader?.formats
    const { disableNuxtUiIntegration, ...defaults } = { ...options.options, ...config?.options }

    if (!disableNuxtUiIntegration && (hasNuxtModule('@nuxt/ui') || hasNuxtModule('@nuxt/ui-pro'))) {
      defaults.blackColor ??= 'var(--ui-text-highlighted, #000000)'
      defaults.whiteColor ??= 'var(--ui-bg, #FFFFFF)'
    }

    nuxt.options.runtimeConfig.public.qrcode = {
      reader: { formats: formats?.length ? formats : [...DEFAULT_READER_FORMATS] },
      options: defaults,
    }

    addPlugin(resolver.resolve('./runtime/plugin'))
    addImportsDir(resolver.resolve('./runtime/app/composables'))
    addServerImportsDir(resolver.resolve('./runtime/server/utils'))
    addComponentsDir({
      path: resolver.resolve('./runtime/app/components'),
      global: options.global,
      watch: false,
    })
  },
})

declare module '@nuxt/schema' {
  interface PublicRuntimeConfig {
    qrcode: {
      reader: Required<NonNullable<ModuleOptions['reader']>>
      options: QrcodeSettings
    }
  }
}
