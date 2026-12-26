# Nuxt QRCode

## Checks

Use the Node.js and pnpm versions in `package.json`. Run `pnpm install` and `pnpm dev:prepare` before the first check. The module-builder 1.0.4 patch restores the default export in development declarations.

1. Run `pnpm lint:fix`, `pnpm typecheck` and `pnpm test`. Vitest covers pure generation, Vue behavior and HTTP requests against `playgrounds/basic/`. Review SVG snapshot changes before accepting them.
2. Run `pnpm prepack` for runtime changes and `pnpm dev:prepare` to restore the source links.
