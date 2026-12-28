import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'

import type { ModuleOptions } from '../../../src/module'
import * as camera from '../../../src/runtime/app/reader/_camera'
import * as scanner from '../../../src/runtime/app/reader/_scanner'
import {
  QRcodeStream,
  QRcodeCapture,
  QRcodeDropZone,
  useQRcodeRead,
  type QRcodeReader,
} from '../../../src/runtime/vue'

describe('reader defaults', () => {
  it('does not offer unknown as a scannable format', () => {
    let reader!: QRcodeReader
    const wrapper = mount({
      setup() {
        reader = useQRcodeRead({ formats: { qr_code: false, unknown: true } })
        return () => null
      },
    })
    expect(reader.availableFormats).not.toHaveProperty('unknown')
    expect(reader.formats.value).toEqual([])
    wrapper.unmount()
  })

  it('exposes formats as the only reader setting and defaults to QR codes', async () => {
    expectTypeOf<keyof NonNullable<ModuleOptions['reader']>>().toEqualTypeOf<'formats'>()

    const wrapper = await mountSuspended({
      setup() {
        const { formats } = useQRcodeRead()
        return () => formats.value.join(',')
      },
    })
    expect(wrapper.text()).toBe('qr_code')
    wrapper.unmount()
  })
})

describe('QRcodeStream', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each([
    ['NotAllowedError', 'CAMERA_ACCESS_DENIED'],
    ['NotFoundError', 'CAMERA_NOT_FOUND'],
    ['NotReadableError', 'CAMERA_UNAVAILABLE'],
    ['OverconstrainedError', 'CAMERA_CONSTRAINTS_UNSATISFIED'],
  ])('classifies %s while requesting camera access', async (name, code) => {
    const cause = new DOMException('Camera could not start', name)
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: async () => {
          throw cause
        },
      },
    })

    const wrapper = mount(QRcodeStream)
    await flushPromises()

    expect(wrapper.emitted('error')).toMatchObject([[{ name: 'QRcodeReaderError', code, cause }]])
    wrapper.unmount()
  })

  it('distinguishes blocked playback from denied camera access and releases the stream', async () => {
    const cause = new DOMException('Playback blocked', 'NotAllowedError')
    const track = mockCamera()
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(cause)

    const wrapper = mount(QRcodeStream)
    await flushPromises()

    expect(track.stop).toHaveBeenCalledOnce()
    expect(wrapper.emitted('error')).toMatchObject([[{ code: 'CAMERA_PLAYBACK_FAILED', cause }]])
    wrapper.unmount()
  })

  it.each(['reject', 'timeout'] as const)(
    'waits for playback after loadeddata: %s',
    async (outcome) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const track = mockCamera()
      const playback = Promise.withResolvers<void>()
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockReturnValue(playback.promise)
      const scan = vi.spyOn(scanner, 'scan').mockReturnValue(() => {})
      const wrapper = mount(QRcodeStream)
      await flushPromises()
      const video = wrapper.get('video')
      Object.defineProperty(video.element, 'readyState', { value: 2 })
      await video.trigger('loadeddata')
      await vi.advanceTimersByTimeAsync(500)

      const cause = new DOMException('Playback blocked', 'NotAllowedError')
      if (outcome === 'reject') playback.reject(cause)
      await vi.advanceTimersByTimeAsync(5500)

      const error =
        outcome === 'reject'
          ? { code: 'CAMERA_PLAYBACK_FAILED', cause }
          : { code: 'CAMERA_TIMEOUT' }
      expect(wrapper.emitted('error')).toMatchObject([[error]])
      expect(track.stop).toHaveBeenCalledOnce()
      expect(scan).not.toHaveBeenCalled()
      expect(wrapper.emitted('camera-on')).toBeUndefined()
      expect(wrapper.emitted('camera-off')).toBeUndefined()
      wrapper.unmount()
    },
  )

  it('does not replace the default facing mode with the first listed camera', async () => {
    const front = { deviceId: 'front', kind: 'videoinput', label: 'Front' }
    const rear = { deviceId: 'rear', kind: 'videoinput', label: 'Rear' }
    const mediaDevices = Object.assign(new EventTarget(), {
      enumerateDevices: async () => [front, rear],
    })
    vi.stubGlobal('navigator', { mediaDevices })
    let reader!: QRcodeReader
    const wrapper = mount({
      setup() {
        reader = useQRcodeRead()
        return () => null
      },
    })
    await flushPromises()
    expect(reader.cameras.value).toEqual([front, rear])
    expect(reader.selectedCamera.value).toBeUndefined()
    reader.selectedCamera.value = reader.cameras.value[1]
    await reader.refreshCameras()
    expect(reader.selectedCamera.value).toBe(rear)
    wrapper.unmount()
  })

  it('pairs camera events even when switching to an unavailable camera', async () => {
    vi.spyOn(scanner, 'scan').mockReturnValue(() => {})
    vi.spyOn(camera, 'startCamera')
      .mockResolvedValueOnce(mockTrack())
      .mockRejectedValueOnce(new Error('Unavailable'))
    const wrapper = mount(QRcodeStream, { props: { paused: true } })
    await flushPromises()
    expect(wrapper.emitted('camera-off')).toBeUndefined()
    await wrapper.setProps({ paused: false })
    await flushPromises()
    expect(wrapper.emitted('camera-on')).toHaveLength(1)
    await wrapper.setProps({ constraints: { facingMode: 'user' } })
    await flushPromises()
    expect(wrapper.emitted('error')).toHaveLength(1)
    expect(wrapper.emitted('camera-off')).toHaveLength(1)
    wrapper.unmount()
  })

  it.each([false, true])('reports unexpected track termination (started: %s)', async (started) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const track = mockCamera()
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    vi.spyOn(scanner, 'scan').mockReturnValue(() => {})
    const wrapper = mount(QRcodeStream)
    await flushPromises()
    if (started) {
      await wrapper.get('video').trigger('loadeddata')
      await vi.advanceTimersToNextTimerAsync()
    }
    const overlay = wrapper.get<HTMLCanvasElement>('canvas.overlay').element
    overlay.width = started ? 320 : 0
    expect(wrapper.emitted('camera-on') ?? []).toHaveLength(started ? 1 : 0)

    track.readyState = 'ended'
    track.dispatchEvent(new Event('ended'))
    await flushPromises()

    expect(wrapper.emitted('error')).toMatchObject([[{ code: 'CAMERA_UNAVAILABLE' }]])
    expect(wrapper.emitted('camera-off') ?? []).toHaveLength(started ? 1 : 0)
    expect(overlay.width).toBe(0)
    expect(track.stop).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('requests zoom access on demand and applies numeric zoom on the authorized track', async () => {
    const apply = vi.fn<MediaStreamTrack['applyConstraints']>().mockResolvedValue(undefined)
    const start = vi
      .spyOn(camera, 'startCamera')
      .mockResolvedValue(Object.assign(mockTrack(), { applyConstraints: apply }))
    const wrapper = mount(QRcodeStream, {
      props: { formats: [], constraints: { facingMode: 'environment' } },
    })
    await flushPromises()
    await wrapper.setProps({ constraints: { facingMode: 'environment', zoom: true } })
    await flushPromises()
    expect(start).toHaveBeenCalledTimes(2)
    expect(start.mock.calls[1]?.[1].constraints).toMatchObject({ zoom: true })
    await wrapper.setProps({ constraints: { facingMode: 'environment', zoom: 2 } })
    await flushPromises()
    expect(start).toHaveBeenCalledTimes(2)
    expect(apply).toHaveBeenCalledWith({ zoom: 2 })
    wrapper.unmount()
  })

  it('updates torch and camera settings without restarting capture, even after rejection', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const track = mockCamera()
    const apply = vi.fn<MediaStreamTrack['applyConstraints']>().mockResolvedValue(undefined)
    Object.assign(track, {
      applyConstraints: apply,
      getCapabilities: () => ({ torch: true, zoom: { min: 1, max: 4, step: 0.1 } }),
      getSettings: () => ({ width: 640 }),
    })
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    const wrapper = mount(QRcodeStream, {
      props: { formats: [], constraints: { width: 640, facingMode: 'user' } },
    })
    await flushPromises()
    await wrapper.get('video').trigger('loadeddata')
    await vi.advanceTimersByTimeAsync(500)
    await wrapper.setProps({ constraints: { facingMode: 'user', width: 640 } })
    expect(track.stop).not.toHaveBeenCalled()
    expect(apply).not.toHaveBeenCalled()
    await wrapper.setProps({ torch: true })
    await flushPromises()
    expect(apply).toHaveBeenLastCalledWith({ advanced: [{ torch: true }] })
    await wrapper.setProps({ torch: false })
    await flushPromises()
    expect(apply).toHaveBeenLastCalledWith({ advanced: [{ torch: false }] })
    apply.mockRejectedValueOnce(new DOMException('Unavailable', 'OverconstrainedError'))
    await wrapper.setProps({ constraints: { facingMode: 'user', width: { exact: 8000 } } })
    await flushPromises()
    expect(wrapper.emitted('error')).toMatchObject([[{ code: 'CAMERA_CONSTRAINTS_UNSATISFIED' }]])
    await wrapper.setProps({ constraints: { facingMode: 'user', frameRate: 15, zoom: 2 } })
    await flushPromises()
    expect(apply).toHaveBeenCalledWith({ frameRate: 15 })
    expect(apply).toHaveBeenCalledWith({ zoom: 2 })
    expect(wrapper.emitted('camera-on')).toHaveLength(1)
    expect(wrapper.emitted('camera-settings')?.at(-1)?.[0]).toMatchObject({
      settings: { width: 640 },
    })
    expect(track.stop).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(track.stop).toHaveBeenCalledOnce()
  })

  it('stops scanning when the selection is cleared and resumes on the same camera', async () => {
    vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    const start = vi.spyOn(camera, 'startCamera').mockResolvedValue(mockTrack())
    const codes = [{ format: 'qr_code', rawValue: 'Ticket' }]
    const detect = vi.fn<() => Promise<typeof codes>>().mockResolvedValue(codes)
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static async getSupportedFormats() {
          return ['qr_code']
        }
        detect = detect
      },
    )
    const wrapper = mount(QRcodeStream, { props: { scanArea: 'frame' } })
    Object.defineProperty(wrapper.get('video').element, 'readyState', { value: 2 })
    await flushPromises()
    await vi.advanceTimersByTimeAsync(550)
    expect(detect).toHaveBeenCalledOnce()

    for (const formats of [[], ['unknown']] as const) {
      await wrapper.setProps({ formats })
      await flushPromises()
      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(550)
      expect(detect).toHaveBeenCalledOnce()
    }

    await wrapper.setProps({ formats: ['unknown', 'qr_code'] })
    await flushPromises()
    await vi.advanceTimersByTimeAsync(550)
    expect(wrapper.emitted('detect')).toEqual([[codes], [codes]])
    expect(wrapper.emitted('error')).toBeUndefined()
    expect(wrapper.emitted('camera-off')).toBeUndefined()
    expect(start).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('samples delivered frames, respects the interval and reuses equivalent selections', async () => {
    vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    vi.spyOn(camera, 'startCamera').mockResolvedValue(mockTrack())
    const detect = vi.fn<() => Promise<never[]>>(async () => [])
    const supported = vi.fn<() => Promise<string[]>>(async () => ['qr_code', 'ean_13'])
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static getSupportedFormats = supported
        detect = detect
      },
    )
    const wrapper = mount(QRcodeStream, {
      props: { formats: ['qr_code', 'ean_13'], scanArea: 'frame' },
    })
    const video = wrapper.get('video').element
    let next: VideoFrameRequestCallback | undefined
    Object.defineProperties(video, {
      readyState: { value: 2 },
      requestVideoFrameCallback: {
        value: (callback: VideoFrameRequestCallback) => {
          next = callback
          return 1
        },
      },
      cancelVideoFrameCallback: {
        value: () => {
          next = undefined
        },
      },
    })
    await flushPromises()
    let presentedFrames = 0
    async function present(count: number, ms: number) {
      for (let i = 0; i < count; i++) {
        await vi.advanceTimersByTimeAsync(ms)
        const callback = next
        next = undefined
        const time = performance.now()
        callback?.(time, {
          presentedFrames: ++presentedFrames,
          mediaTime: time / 1000,
          width: 640,
          height: 360,
          expectedDisplayTime: time,
          presentationTime: time,
        })
        await flushPromises()
      }
    }
    await present(10, 200)
    expect(detect).toHaveBeenCalledTimes(5)
    await wrapper.setProps({ formats: ['ean_13', 'qr_code', 'qr_code'], track: () => {} })
    await present(6, 50)
    expect(detect).toHaveBeenCalledTimes(11)
    await wrapper.setProps({ scanInterval: 100 })
    await present(6, 50)
    expect(detect).toHaveBeenCalledTimes(14)
    await wrapper.setProps({ scanInterval: 0, track: undefined })
    await present(6, 16)
    await vi.advanceTimersByTimeAsync(2000)
    expect(detect).toHaveBeenCalledTimes(20)
    expect(supported).toHaveBeenCalledOnce()
    wrapper.unmount()
    expect(next).toBeUndefined()
  })

  it('discards obsolete native work without starting a fallback or piling up detections', async () => {
    vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    vi.spyOn(camera, 'startCamera').mockResolvedValue(mockTrack())
    const pending = Promise.withResolvers<never[]>()
    const codes = [{ format: 'code_128', rawValue: 'current' }]
    const detect = vi
      .fn<() => Promise<typeof codes>>()
      .mockResolvedValue(codes)
      .mockReturnValueOnce(pending.promise)
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static async getSupportedFormats() {
          return ['qr_code', 'code_128']
        }
        detect = detect
      },
    )
    const wrapper = mount(QRcodeStream, { props: { scanInterval: 0, scanArea: 'frame' } })
    Object.defineProperties(wrapper.get('video').element, {
      readyState: { value: 2 },
      currentTime: { get: () => performance.now() / 1000 },
    })
    await flushPromises()
    await vi.advanceTimersByTimeAsync(550)
    for (const formats of [['code_128'], ['qr_code'], ['code_128']] as const) {
      await wrapper.setProps({ formats })
      await vi.advanceTimersByTimeAsync(550)
    }
    expect(detect).toHaveBeenCalledOnce()
    pending.reject(new Error('Obsolete frame'))
    await vi.advanceTimersByTimeAsync(50)
    expect(wrapper.emitted('detect')).toEqual([[[{ format: 'code_128', rawValue: 'current' }]]])
    expect(wrapper.emitted('error')).toBeUndefined()
    wrapper.unmount()
  })

  it('distinguishes formats, follows visible codes and ignores brief empty frames', async () => {
    vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    vi.spyOn(camera, 'startCamera').mockResolvedValue(mockTrack())
    const a = { format: 'code_128', rawValue: '4006381333931' }
    const b = { ...a, format: 'ean_13' }
    const frames = [[a], [], [a], [b], [a, b], [a], [b], [], [], [], [b]]
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static async getSupportedFormats() {
          return ['code_128', 'ean_13']
        }
        async detect() {
          return frames.shift() ?? []
        }
      },
    )
    const wrapper = mount(QRcodeStream, {
      props: { formats: ['code_128', 'ean_13'], scanInterval: 500, scanArea: 'frame' },
    })
    Object.defineProperties(wrapper.get('video').element, {
      readyState: { value: 2 },
      currentTime: { get: () => performance.now() / 1000 },
    })
    await flushPromises()
    // Allow eleven scans at two scans per second, including animation frame rounding.
    await vi.advanceTimersByTimeAsync(6000)

    expect(frames).toHaveLength(0)
    expect(wrapper.emitted('detect')).toEqual([[[a]], [[b]], [[a, b]], [[b]], [[b]]])
    wrapper.unmount()
  })

  it('releases a camera that became available after unmount', async () => {
    const pending = Promise.withResolvers<MediaStream>()
    const getUserMedia = vi.fn<MediaDevices['getUserMedia']>(() => pending.promise)
    const stop = vi.fn<() => void>()
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
    const wrapper = await mountSuspended(QRcodeStream, { props: { paused: true } })
    expect(getUserMedia).not.toHaveBeenCalled()

    await wrapper.setProps({ paused: false })
    expect(getUserMedia).toHaveBeenCalledOnce()
    wrapper.unmount()
    pending.resolve(Object.assign(new MediaStream(), { getTracks: () => [{ stop }] }))
    await flushPromises()

    expect(stop).toHaveBeenCalledOnce()
    expect(wrapper.emitted('camera-on')).toBeUndefined()
  })
})

describe('image readers', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('lets the browser choose saved files unless camera capture is requested', () => {
    const picker = mount(QRcodeCapture)
    expect(picker.get('input').attributes('capture')).toBeUndefined()
    picker.unmount()

    const capture = mount(QRcodeCapture, { attrs: { capture: 'environment' } })
    expect(capture.get('input').attributes('capture')).toBe('environment')
    capture.unmount()
  })

  it('returns an empty result per dropped image without fetching when detection is off', async () => {
    const fetchImage = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchImage)
    const wrapper = mount(QRcodeDropZone, { props: { formats: [] } })
    await wrapper.trigger('drop', {
      dataTransfer: {
        files: [],
        getData: () => `${location.origin}/a.png\n${location.origin}/b.png`,
      },
    })
    await flushPromises()

    expect(fetchImage).not.toHaveBeenCalled()
    expect(wrapper.emitted('detect')).toEqual([[[]], [[]]])
    expect(wrapper.emitted('error')).toBeUndefined()
    wrapper.unmount()
  })

  it('reports a rejected image URL without including the URL in the message', async () => {
    const wrapper = mount(QRcodeDropZone)

    await wrapper.trigger('drop', {
      dataTransfer: { files: [], getData: () => 'https://other.invalid/private.png' },
    })
    await flushPromises()

    expect(wrapper.emitted('error')).toMatchObject([
      [{ code: 'IMAGE_LOAD_FAILED', message: expect.not.stringContaining('private.png') }],
    ])
    expect(wrapper.emitted('detect')).toBeUndefined()
    wrapper.unmount()
  })

  it('prefers a dropped file over its URI representation', async () => {
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static async getSupportedFormats() {
          return ['qr_code']
        }
        async detect() {
          return [{ rawValue: 'A21' }]
        }
      },
    )
    const wrapper = mount(QRcodeDropZone)
    await wrapper.trigger('drop', {
      dataTransfer: {
        files: [new File([], 'ticket.png')],
        getData: () => 'https://other.invalid/ticket.png',
      },
    })
    await flushPromises()
    expect(wrapper.emitted('detect')).toHaveLength(1)
    expect(wrapper.emitted('error')).toBeUndefined()
    wrapper.unmount()
  })

  it.each([QRcodeCapture, QRcodeDropZone])(
    'passes the requested formats and returns native detections',
    async (component) => {
      const codes = [{ rawValue: 'A21' }]
      const detect = vi.fn<(file: File) => Promise<typeof codes>>(() => Promise.resolve(codes))
      const configured = vi.fn<(options: unknown) => void>()
      vi.stubGlobal(
        'BarcodeDetector',
        class {
          static getSupportedFormats() {
            return Promise.resolve(['code_128'])
          }
          constructor(options: unknown) {
            configured(options)
          }
          detect = detect
        },
      )
      const wrapper = await mountSuspended(component, { props: { formats: ['code_128'] } })
      const input = wrapper.get('input')
      const file = new File([], 'ticket.png')
      Object.defineProperty(input.element, 'files', { value: [file] })

      await input.trigger('change')
      await flushPromises()

      expect(configured).toHaveBeenCalledWith({ formats: ['code_128'] })
      expect(detect).toHaveBeenCalledWith(file)
      expect(wrapper.emitted('detect')).toEqual([[codes]])
      wrapper.unmount()
    },
  )
})

function mockTrack(): MediaStreamTrack {
  return Object.assign(Object.create(MediaStreamTrack.prototype), {
    getCapabilities: () => ({}),
    getSettings: () => ({}),
  })
}

function mockCamera() {
  const track = Object.assign(new EventTarget(), {
    readyState: 'live',
    stop: vi.fn<() => void>(),
  })
  const stream = Object.assign(new MediaStream(), {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  })
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => stream } })
  return track
}
