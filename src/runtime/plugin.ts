import { defineNuxtPlugin } from '#app'

import { qrcodeDefaults } from './app/defaults'

export default defineNuxtPlugin((nuxtApp) => {
  const { reader } = nuxtApp.$config.public.qrcode
  nuxtApp.vueApp.provide(qrcodeDefaults, { formats: reader.formats })
})
