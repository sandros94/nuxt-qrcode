import { QRcodePngError } from './errors'

export { QRcodePngError, type QRcodePngErrorCode } from './errors'

export interface ToPNGOptions {
  /** Output width and height in pixels, from 1 to 4096. Defaults to 512. */
  width?: number
  /** Color behind transparent areas. Omit to keep the SVG's transparency. */
  background?: string
}

/** Convert a trusted, self-contained QR SVG to PNG bytes with the optional Takumi peer. */
export async function toPNG(
  svg: string,
  { width = 512, background }: ToPNGOptions = {},
): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof svg !== 'string' || !/^\s*<svg[\s>]/.test(svg) || !svg.trimEnd().endsWith('</svg>')) {
    throw new TypeError('Pass the SVG string returned by renderSVG().')
  }
  if (!Number.isInteger(width) || width < 1 || width > 4096) {
    throw new RangeError('Set width to an integer from 1 to 4096 pixels.')
  }

  const renderer = await createRenderer()
  try {
    // Pass bytes as a single image, not as HTML or a URL to resolve.
    const src = new TextEncoder().encode(svg)
    return await renderer.render(
      { type: 'image', src, width, height: width, style: { backgroundColor: background } },
      { width, height: width, format: 'png' },
    )
  } catch (cause) {
    throw new QRcodePngError('PNG_RENDER_FAILED', { cause })
  } finally {
    renderer.free()
  }
}

async function createRenderer(): Promise<import('@takumi-rs/wasm').Renderer> {
  try {
    const [{ default: init, Renderer }, { default: input }] = await Promise.all([
      import('@takumi-rs/wasm'),
      // In browsers use the asset URL. Takumi's automatic fetch caches a rejected promise.
      import('#nuxt-qrcode-png-wasm'),
    ])
    // Takumi shares WASM initialization. Keep each renderer's image cache local to one call.
    await init({ module_or_path: input })
    return new Renderer()
  } catch (cause) {
    throw new QRcodePngError('PNG_LOAD_FAILED', { cause })
  }
}
