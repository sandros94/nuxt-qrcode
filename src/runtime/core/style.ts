import type { SVGMarkerVariant, SVGParts, SVGStyle, SVGVariant } from './svg/render'

export function resolveVariants(
  variant: SVGStyle['variant'],
): Required<SVGParts<SVGVariant, SVGMarkerVariant>> {
  const { pixel, marker, inner } = resolveParts<SVGVariant>(variant, 'default')

  return {
    pixel,
    marker: marker === 'dots' ? 'default' : marker,
    inner: inner === 'dots' ? 'default' : inner,
  }
}

export function resolveParts<T extends SVGVariant | number>(
  setting: T | SVGParts<T> | undefined,
  fallback: T,
): Required<SVGParts<T>> {
  if (typeof setting === 'string' || typeof setting === 'number') {
    return { pixel: setting, marker: setting, inner: setting }
  }

  const marker = setting?.marker ?? fallback

  return { pixel: setting?.pixel ?? fallback, marker, inner: setting?.inner ?? marker }
}
