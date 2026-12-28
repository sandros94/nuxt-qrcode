export default defineAppConfig({
  ui: {
    colors: { primary: 'green', neutral: 'neutral' },
    prose: {
      code: { base: 'wrap-anywhere' },
      pre: { slots: { filename: 'wrap-anywhere pe-8' } },
    },
    footer: { slots: { root: 'border-t border-default', left: 'text-sm text-muted' } },
  },
  seo: { siteName: 'Nuxt QRCode' },
  repository: 'https://github.com/sandros94/nuxt-qrcode',
})
