export * from './qrcode/svg/render'

export function base64Encode(data: Uint8Array | string): string {
  const encodedData: Uint8Array & { toBase64?: () => string } =
    data instanceof Uint8Array ? data : new TextEncoder().encode(data)

  if (typeof encodedData.toBase64 === 'function') {
    return encodedData.toBase64()
  }

  return btoa(String.fromCodePoint(...encodedData))
}
