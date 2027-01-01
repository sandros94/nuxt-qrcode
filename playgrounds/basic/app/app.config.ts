export default defineAppConfig({
  qrcode: {
    template: {
      render: ({ body }) => `<title>Playground QR code</title>${body}`,
    },
  },
})
