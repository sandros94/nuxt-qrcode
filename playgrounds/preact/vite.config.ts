import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [nitro()],
  environments: {
    client: {
      build: {
        rolldownOptions: { input: './src/entry-client.tsx' },
      },
    },
  },
})
