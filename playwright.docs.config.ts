import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4174'

export default defineConfig({
  testDir: './test/docs',
  use: { baseURL },
  webServer: {
    command: 'node docs/.output/server/index.mjs',
    env: { HOST: '127.0.0.1', PORT: '4174' },
    url: baseURL,
  },
})
