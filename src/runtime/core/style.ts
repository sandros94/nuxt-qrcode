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

export function mergeStyle<T extends SVGStyle>(options: T, defaults?: T): T {
  if (!defaults) return options

  const resolved = { ...defaults, ...defined(options) }

  if (typeof defaults.variant === 'object' && typeof options.variant === 'object') {
    resolved.variant = { ...defaults.variant, ...defined(options.variant) }
  }

  if (typeof defaults.radius === 'object' && typeof options.radius === 'object') {
    resolved.radius = { ...defaults.radius, ...defined(options.radius) }
  }

  return resolved
}

function defined<T extends object>(options: T): Partial<T> {
  const values: Partial<T> = { ...options }
  for (const key in values) {
    if (values[key] === undefined) delete values[key]
  }

  return values
}
