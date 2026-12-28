import { fileURLToPath } from 'node:url'

import { defineVitestProject } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    silent: true,
    projects: [
      {
        extends: true,
        resolve: { alias: { '#qrcode': fileURLToPath(new URL('src/runtime/', import.meta.url)) } },
        test: {
          name: 'unit',
          testTimeout: 1000,
          include: ['test/unit/**/*.{test,spec}.ts'],
          environment: 'node',
        },
      },
      await defineVitestProject({
        extends: true,
        test: {
          name: 'nuxt',
          testTimeout: 5000,
          include: ['test/nuxt/**/*.{test,spec}.ts'],
          environment: 'nuxt',
          environmentOptions: {
            nuxt: {
              rootDir: fileURLToPath(new URL('test/nuxt/', import.meta.url)),
            },
          },
        },
      }),
      {
        extends: true,
        test: {
          name: 'e2e',
          testTimeout: 30000,
          include: ['test/e2e/**/*.{test,spec}.ts'],
          environment: 'node',
        },
      },
    ],
  },
})
