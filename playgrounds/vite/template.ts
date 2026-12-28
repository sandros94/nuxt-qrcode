import { defineTemplate } from 'nuxt-qrcode/core'

export const ticket = defineTemplate({
  foreground: '#142756',
  variant: { pixel: 'rounded', marker: 'default' },
  render: ({ body }) => `<title>Entry ticket</title>${body}`,
})
