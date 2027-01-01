const site = {
  name: 'Nuxt QRCode',
  url: 'https://qrcode.s94.dev',
}

function movedPage(to: string) {
  // Prerendered HTML would shadow the HTTP redirect on static hosts.
  return { redirect: { to, statusCode: 301 }, prerender: false } as const
}

export default defineNuxtConfig({
  modules: [
    '@nuxt/ui',
    '../src/module',
    '@nuxt/content',
    '@nuxtjs/seo',
    'nuxt-llms',
    '@nuxtjs/plausible',
  ],

  css: ['~/assets/css/main.css'],
  site,
  $development: { site: { url: 'http://localhost:3000' } },
  app: { head: { link: [{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }] } },
  ui: { prose: true, content: true },
  content: {
    experimental: { sqliteConnector: 'native' },
    build: {
      markdown: {
        highlight: { langs: ['bash', 'ts', 'vue', 'json', 'html', 'http'] },
        toc: { searchDepth: 1 },
      },
    },
  },
  compatibilityDate: '2026-06-30',

  icon: { clientBundle: { scan: true } },

  plausible: {
    apiHost: 'https://plausible.digitoolmedia.com',
    autoPageviews: false,
    autoOutboundTracking: false,
  },

  llms: {
    domain: site.url,
    title: site.name,
    description:
      'Generate QR codes and barcodes, share SVG images and scan locally with Nuxt, Vue or Vite.',
    sections: ['Guide', 'QRcode', 'Barcodes'].map((title) => ({
      title,
      contentCollection: 'docs',
      contentFilters: [{ field: 'path', operator: 'LIKE', value: `/${title.toLowerCase()}%` }],
    })),
  },

  seo: {
    automaticTwitterTags: false,
    // HTML minification rewrites Shiki's style text before Vue hydrates code examples.
    minify: false,
  },
  ogImage: { enabled: false },
  qrcode: { options: { foreground: 'var(--ui-primary, #000000)' } },
  sitemap: { zeroRuntime: true },

  routeRules: {
    '/guide/migration/from-v0.4': { prerender: true },
    '/generate/qrcode': movedPage('/qrcode'),
    '/generate/use-qrcode': movedPage('/qrcode/vue'),
    '/read/qrcode-stream': movedPage('/qrcode/reading#scan-with-a-camera'),
    '/read/qrcode-capture': movedPage('/qrcode/reading#choose-a-saved-image'),
    '/read/qrcode-drop-zone': movedPage('/qrcode/reading#drop-an-image'),
    '/**': { headers: { 'Referrer-Policy': 'no-referrer' } },
  },
  nitro: { prerender: { routes: ['/', '/playground'], crawlLinks: true } },
})
