import { renderToString } from 'preact-render-to-string'

import { App } from './app.tsx'
// oxlint-disable-next-line import/default -- Nitro exports the asset manifest, not the client module.
import client from './entry-client?assets=client'

export default {
  fetch() {
    const html = renderToString(
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>QR code with Preact</title>
          <script type="module" src={client.entry} />
        </head>
        <body>
          <App />
        </body>
      </html>,
    )

    return new Response(`<!doctype html>${html}`, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  },
}
