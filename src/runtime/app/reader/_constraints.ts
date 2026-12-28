import type { Point2D } from 'barcode-detector/pure'

const ptz = ['pan', 'tilt', 'zoom'] as const
const modes = ['focusMode', 'exposureMode', 'whiteBalanceMode'] as const
const adjustments = [
  'focusDistance',
  'exposureCompensation',
  'exposureTime',
  'iso',
  'colorTemperature',
  'brightness',
  'contrast',
  'saturation',
  'sharpness',
] as const
const effects = [
  'backgroundBlur',
  'backgroundSegmentationMask',
  'eyeGazeCorrection',
  'faceFraming',
] as const
const imageKeys = new Set<string>([
  ...ptz,
  ...modes,
  ...adjustments,
  ...effects,
  'torch',
  'pointsOfInterest',
])
const sourceKeys = new Set(['deviceId', 'groupId', 'facingMode'])

type PTZ = (typeof ptz)[number]
type Adjustment = (typeof adjustments)[number]
type Mode = (typeof modes)[number]
type Effect = (typeof effects)[number]

type CameraConstraintSet = MediaTrackConstraintSet &
  Partial<
    Record<PTZ, ConstrainDouble | boolean> &
      Record<Adjustment, ConstrainDouble> &
      Record<Mode | 'resizeMode', ConstrainDOMString> &
      Record<Effect | 'torch', ConstrainBoolean> & {
        pointsOfInterest: Point2D[] | { exact?: Point2D[]; ideal?: Point2D[] }
      }
  >

export interface CameraConstraints extends CameraConstraintSet {
  advanced?: CameraConstraintSet[]
}

export type CameraCapabilities = MediaTrackCapabilities &
  Partial<
    Record<PTZ | Adjustment, DoubleRange & { step?: number }> &
      Record<Mode | 'resizeMode', string[]> &
      Record<Effect, boolean[]> & { torch: boolean | boolean[]; pointsOfInterest: boolean }
  >

export type CameraSettings = MediaTrackSettings &
  Partial<
    Record<PTZ | Adjustment, number> &
      Record<Mode | 'resizeMode', string> &
      Record<Effect, boolean> & { pointsOfInterest: Point2D[] }
  >

export interface CameraState {
  settings: CameraSettings
  capabilities: CameraCapabilities
}

export function cameraState(track: MediaStreamTrack): CameraState {
  return { capabilities: track.getCapabilities?.() ?? {}, settings: track.getSettings?.() ?? {} }
}

// Constraint dictionaries are unordered. Lists of preferences and advanced sets aren't.
export function constraintKey(value: CameraConstraints): string {
  return JSON.stringify(value, (_, item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item
    const entries = Object.entries(item)
    entries.sort(([a], [b]) => a.localeCompare(b))
    return Object.fromEntries(entries)
  })
}

function source({ deviceId, groupId, facingMode }: CameraConstraintSet) {
  return { deviceId, groupId, facingMode }
}

function sourceKey(constraints: CameraConstraints): string {
  return constraintKey({
    ...source(constraints),
    advanced:
      constraints.advanced
        ?.filter((set) => Object.keys(set).some((key) => sourceKeys.has(key)))
        .map(source) ?? [],
  })
}

function requestsAccess(constraints: CameraConstraints, name: PTZ) {
  return constraints[name] === true || constraints.advanced?.some((set) => set[name] === true)
}

export function needsCamera(next: CameraConstraints, previous: CameraConstraints): boolean {
  // Asking for PTZ access can require a new permission prompt. Using the range doesn't.
  return (
    sourceKey(next) !== sourceKey(previous) ||
    ptz.some((name) => requestsAccess(next, name) && !requestsAccess(previous, name))
  )
}

// Chromium rejects image controls and video settings in the same applyConstraints call.
// Keep each advanced preference atomic rather than applying half a preference.
function liveSettings({ advanced, ...base }: CameraConstraints) {
  const video: CameraConstraints = {}
  const image: CameraConstraints = {}
  for (const [key, value] of Object.entries(base)) {
    if (!sourceKeys.has(key)) Object.assign(imageKeys.has(key) ? image : video, { [key]: value })
  }
  for (const set of advanced ?? []) {
    const keys = Object.keys(set)
    if (keys.every((key) => sourceKeys.has(key))) continue
    const group = keys.some((key) => imageKeys.has(key)) ? image : video
    group.advanced ??= []
    group.advanced.push(set)
  }
  return { video, image }
}

export function cameraUpdates(
  track: MediaStreamTrack,
  initial: CameraConstraints,
  signal: AbortSignal,
) {
  let applied = liveSettings(initial)
  let torchOn = false

  return async (constraints: CameraConstraints, torch: boolean) => {
    const next = liveSettings(constraints)
    const support: CameraCapabilities = track.getCapabilities?.() ?? {}
    if (
      (torch || torchOn) &&
      (Array.isArray(support.torch) ? support.torch.includes(true) : support.torch)
    ) {
      next.image.advanced = [...(next.image.advanced ?? []), { torch }]
    }

    const videoChanged = constraintKey(applied.video) !== constraintKey(next.video)
    const imageChanged = constraintKey(applied.image) !== constraintKey(next.image)
    if (!videoChanged && !imageChanged) return

    // An empty dictionary resets the track, not just one group. Restore remaining requests.
    if (
      (videoChanged && !Object.keys(next.video).length) ||
      (imageChanged && !Object.keys(next.image).length)
    ) {
      await track.applyConstraints({})
      applied = { video: {}, image: {} }
    }
    if (!signal.aborted && constraintKey(applied.video) !== constraintKey(next.video)) {
      await track.applyConstraints(next.video)
      applied.video = next.video
    }
    if (!signal.aborted && Object.keys(next.image).length) {
      await track.applyConstraints(next.image)
      applied.image = next.image
      torchOn = torch
    }
  }
}
