import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173'

export default defineConfig({
  testDir: './test/browser',
  use: {
    baseURL,
    launchOptions: {
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
  webServer: {
    command:
      'pnpm -F nuxt-qrcode-vite build && pnpm -F nuxt-qrcode-vite exec vite preview --host 127.0.0.1 --strictPort',
    url: baseURL,
  },
})
