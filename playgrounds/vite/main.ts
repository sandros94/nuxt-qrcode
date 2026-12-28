import { installQRcode } from 'nuxt-qrcode/vue'
import { createApp, createSSRApp } from 'vue'

import App from './App.vue'

export function createTicketApp() {
  const create = import.meta.env.DEV && !import.meta.env.SSR ? createApp : createSSRApp
  return create(App).use(installQRcode, { options: { border: 4 } })
}

if (!import.meta.env.SSR) createTicketApp().mount('#app')
