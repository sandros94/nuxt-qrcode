import vue from '@vitejs/plugin-vue'
import qrcode from 'nuxt-qrcode/vite'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [vue(), qrcode()] })
