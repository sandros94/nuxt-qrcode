import { defineNuxtPlugin } from '#app'

import { qrcodeDefaults } from './app/defaults'

export default defineNuxtPlugin((nuxtApp) => {
  const { options, reader } = nuxtApp.$config.public.qrcode
  nuxtApp.vueApp.provide(qrcodeDefaults, { options, formats: reader.formats })
})
