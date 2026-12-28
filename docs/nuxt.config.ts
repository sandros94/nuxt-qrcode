const site = {
  name: 'Nuxt QRCode',
  url: 'https://qrcode.s94.dev',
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
      'Generate QR codes, share SVG designs and read barcodes locally with Nuxt, Vue or Vite.',
    sections: ['Guide', 'Recipes', 'Deploy', 'Reference'].map((title) => ({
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
    '/guide/migration': { redirect: '/guide/migration/from-v0.4' },
    '/guide/migration/from-v0.4': { prerender: true },
    '/recipes': { redirect: '/recipes/client' },
    '/deploy': { redirect: '/deploy/ssr' },
    '/reference': { redirect: '/reference/config' },
    '/**': { headers: { 'Referrer-Policy': 'no-referrer' } },
  },
  nitro: { prerender: { routes: ['/', '/playground'], crawlLinks: true } },
})
