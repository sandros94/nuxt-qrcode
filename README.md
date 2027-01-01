# Nuxt QRCode

Generate QR codes and barcodes on the server or in the browser. Scan images and camera frames locally. Use the Nuxt module, import Vue components in Vite, or work directly with the framework-independent APIs.

[Documentation](https://qrcode.s94.dev) · [Release notes](CHANGELOG.md)

```bash
pnpm add nuxt-qrcode
```

## Nuxt

The module requires Nuxt 4.6 or newer and supports Nitro 2 and 3.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['nuxt-qrcode'],
})
```

```vue
<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'

const ticket = ref('Ticket 720')
const svg = useQRcode(ticket)
</script>

<template>
  <QRcode :value="ticket" width="240" />
  <a :href="toDataURL(svg)" download="ticket.svg">Download ticket</a>
  <QRcodeCapture @detect="(codes) => (ticket = codes[0]?.rawValue ?? ticket)" />
</template>
```

In Vue, `useQRcode(data, options)` returns a readonly ref. In a Nuxt server route, it returns a string. Both use the same renderer and module defaults.

## Vite and other runtimes

Use `nuxt-qrcode/core` without a plugin, Vue or a DOM. Export a template from your package and pass it directly to the renderer, composable or `QRcode` component.

```ts
import { defineTemplate, encode, renderSVG } from 'nuxt-qrcode/core'

export const ticket = defineTemplate({
  foreground: '#142756',
  variant: { pixel: 'rounded', marker: 'default' },
})

const matrix = encode('Ticket 720')
const svg = renderSVG(matrix, { template: ticket })
```

QR codes default to error correction level `M` or stronger if the same grid can hold it. To use an [exact level](docs/content/2.qrcode/11.core.md#encoding-options), pass `{ ecc: 'M', boostEcc: false }`.

For Vue 3.5, add `qrcode()` from `nuxt-qrcode/vite` alongside `@vitejs/plugin-vue`. Import components and composables explicitly from `nuxt-qrcode/vue`. See [Vite setup](docs/content/1.guide/04.vite.md) and [template options](docs/content/2.qrcode/03.templates.md).

Use `inset` or the Vue `#inset` slot to [center a logo or icon](docs/content/2.qrcode/04.icons.md).

## PNG exports

For [browser downloads](docs/content/2.qrcode/05.downloads.md#download-a-png), Canvas needs no extra dependency. On Node, consider [Sharp or IPX](docs/content/2.qrcode/07.server-png.md). For a portable fallback, install `@takumi-rs/wasm` and use the separate [PNG converter](docs/content/2.qrcode/13.png.md):

```ts
import { renderSVG } from 'nuxt-qrcode/core'
import { toPNG } from 'nuxt-qrcode/png'

const png = await toPNG(renderSVG('Ticket 720'), { width: 512 })
```

Only PNG conversion needs Takumi. It runs locally and can block the calling thread. Check the [Nitro configuration](docs/content/2.qrcode/13.png.md#nitro-and-nuxt) for your deployment.

## Writing barcodes

Use `nuxt-qrcode/writer` for ISBN, ISMN, EAN-8, EAN-13, UPC-A, UPC-E and Code 128. It loads a separate local WebAssembly asset on the first write. QR generation stays synchronous and needs no WebAssembly.

```ts
import { writeBarcode } from 'nuxt-qrcode/writer'

const svg = await writeBarcode('9780306406157', { format: 'isbn' })
```

Pass a string including the check digit. See [barcode formats and options](docs/content/3.barcodes/08.writer.md).

## Reading codes

- `QRcodeCapture` reads files. `QRcodeDropZone` accepts dropped images and keyboard selection.
- `QRcodeStream` renders its preview during SSR. It requests camera access after mounting on HTTPS or localhost. Set `paused` to release the camera.
- `createDetector(formats)` from `nuxt-qrcode/reader` reads images without Vue. It uses the browser's native detector when supported and loads a local WebAssembly fallback as needed.

Use `BarcodeCapture`, `BarcodeDropZone`, `BarcodeStream` or `useBarcodeRead()` to start with the writer formats, including ISBN and ISMN, instead of QR codes. Without Vue, import `createDetector` and `BARCODE_READER_FORMATS` from `nuxt-qrcode/reader` and call `createDetector(BARCODE_READER_FORMATS)`.

Both sets of components emit `detect` and `error`. Treat decoded text as untrusted input.

## Handling errors

Import `QRcodeEncodeError`, `QRcodeReaderError` and `BarcodeWriterError` from `nuxt-qrcode/errors` to [handle failures by code](docs/content/1.guide/11.errors.md) without adding WebAssembly assets to your build. Each feature also exports its own error class.

## Development

Use Node.js 24.17 or newer and the pnpm version pinned in `package.json`.

```bash
pnpm install
pnpm dev:prepare
pnpm dev          # Nuxt playground
pnpm dev:vite     # Vue and Vite
pnpm dev:preact   # Preact and Vite with Nitro 3 SSR
pnpm docs         # Documentation site
```

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm prepack`. For the browser suite, run `pnpm exec playwright install chromium` once and then `pnpm test:browser`. Run `pnpm dev:prepare` again after packing to restore source links.

## Credits

Thanks to Niklas Gruhn and the contributors to [vue-qrcode-reader](https://github.com/gruhn/vue-qrcode-reader). Version 5.7.3 was the starting point for our reader components. We now develop them independently, prioritizing server-side rendering and a typed Vue API over keeping the two implementations in sync.

`vue-qrcode-reader`: Copyright (c) 2017 Niklas Gruhn.

## License

<!-- automd:contributors license=MIT -->

Published under the [MIT](https://github.com/sandros94/nuxt-qrcode/blob/main/LICENSE) license. Made by [community](https://github.com/sandros94/nuxt-qrcode/graphs/contributors) 💛 <br><br> <a href="https://github.com/sandros94/nuxt-qrcode/graphs/contributors"> <img src="https://contrib.rocks/image?repo=sandros94/nuxt-qrcode" /> </a>

<!-- /automd -->
