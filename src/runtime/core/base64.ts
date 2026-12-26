/** Convert an existing SVG to an image source without re-encoding its payload. */
export function toDataURL(svg: string): `data:image/svg+xml;base64,${string}` {
  const bytes = new TextEncoder().encode(svg)

  if ('toBase64' in bytes && typeof bytes.toBase64 === 'function') {
    return `data:image/svg+xml;base64,${bytes.toBase64()}`
  }

  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
  }

  return `data:image/svg+xml;base64,${btoa(binary)}`
}
