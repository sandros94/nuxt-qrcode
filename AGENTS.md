# Nuxt QRCode

## Runtime boundaries

- `src/module.ts` registers Nuxt components, composables and the server utility. Keep `nuxt-qrcode/core` independent of Nuxt, Vue and DOM types. Vue and server generation share the renderer in `src/runtime/core/`.
- `renderSVG()` is the only QR renderer. Use one unit per module. Keep `nuxt-qrcode/png` separate. Convert trusted SVG with the optional `@takumi-rs/wasm` peer, free each renderer and verify browser retries and detached Nitro outputs. Don't enable WASM globally or re-export PNG from core. The docs playground uses Canvas locally on request. Test `dots` directly with solid finder rings and centers.
- Keep insets centered. Reject overlaps with reserved patterns instead of moving the image or changing the QR version. Don't add image references or templates to shared design URLs or the public image API.
- `src/runtime/app/` also ships to standalone Vue apps. Declare component props, emits and slots in TypeScript. Render reader markup during SSR and request camera access only after mount.
- `nuxt-qrcode/reader` works without Vue. Load the local ZXing reader only when native detection can't handle the formats or input. Keep the WASM version aligned with `barcode-detector` and preserve the reader attribution in `README.md`.
- The `Barcode*` readers share the QR components and default to `BARCODE_READER_FORMATS`. Keep its type in sync with all writable formats without importing the writer at runtime. Preserve detector results even when a retail identifier decodes as EAN-13.
- Keep `nuxt-qrcode/writer` independent of the reader and QR core. Check the `#nuxt-qrcode-writer` browser and Node asset loaders and the Nitro virtual module against a detached production build. Never fall back to a CDN.
- Define public errors in `src/runtime/errors.ts` without imports. Re-export each class from its feature entry, never the reverse. Otherwise Vite can emit unused WASM assets for `nuxt-qrcode/errors`. Preserve native validation errors and wrapped causes. Add new codes to the [error guide](docs/content/1.guide/11.errors.md) without changing the meaning of existing codes.
- Update `docs/content/` with public API changes. Put design utilities in `docs/shared/utils/` so Nuxt and Nitro can auto-import them. Keep the payload in the fragment until the user requests a server preview or public image. Never put reader inputs or results in URLs, analytics or storage.

## Checks

Use the Node.js and pnpm versions in `package.json`. Run `pnpm install` and `pnpm dev:prepare` before the first check. The module-builder 1.0.4 patch restores the default export in development declarations.

Reuse each app build and server across its suite. Add Nuxt HTTP tests to `test/e2e/playground.spec.ts`. Its single `setup()` builds `playgrounds/basic/` with production output outside the workspace so local dependencies can't mask missing files. Keep Playwright servers in the suite configs, not individual tests or `describe` blocks.

1. Run `pnpm lint:fix`, `pnpm typecheck` and `pnpm test`. Vitest covers pure generation, Vue behavior and the detached Nuxt server. Review SVG snapshot changes before accepting them.
2. For runtime changes, run `pnpm prepack`, `pnpm -F nuxt-qrcode-vite typecheck` and `pnpm test:browser` against the built package. Install Chromium once with `pnpm exec playwright install chromium`. The browser tests decode a real image but simulate the camera. Check permissions, switching and torch on physical devices before release.
3. Check `pnpm -F nuxt-qrcode-preact build` against the built package for Preact, Vite and Nitro 3 SSR without Nuxt or Vue.
4. Run `pnpm dev:prepare` again after building or packing to restore the source links. Run `pnpm test:docs` to build the docs and check the playground, image routes and local reader in Chromium.
