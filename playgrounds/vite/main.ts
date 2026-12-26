import { installQrcode } from 'nuxt-qrcode/vue'
import { createApp, createSSRApp } from 'vue'

import App from './App.vue'

export function createTicketApp() {
  const create = import.meta.env.DEV && !import.meta.env.SSR ? createApp : createSSRApp
  return create(App).use(installQrcode, { options: { border: 4 } })
}

if (!import.meta.env.SSR) createTicketApp().mount('#app')
