import { defineNuxtPlugin, useAppConfig } from '#app'

import { qrcodeDefaults } from './app/defaults'
import { resolveDefaults } from './config'

export default defineNuxtPlugin((nuxtApp) => {
  const { options, reader } = nuxtApp.$config.public.qrcode
  const app = useAppConfig()
  nuxtApp.vueApp.provide(qrcodeDefaults, {
    get options() {
      return resolveDefaults(options, app.qrcode)
    },
    formats: reader.formats,
  })
})
