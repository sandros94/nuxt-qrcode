import type { Plugin } from 'vite'

/** Compile the reader SFCs and their local WebAssembly asset in both Vite environments. */
export default function qrcode(): Plugin {
  return {
    name: 'nuxt-qrcode',
    config() {
      return {
        optimizeDeps: { exclude: ['nuxt-qrcode'] },
        ssr: { noExternal: ['nuxt-qrcode'] },
      }
    },
  }
}
