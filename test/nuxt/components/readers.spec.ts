import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'

import type { ModuleOptions } from '../../../src/module'
import * as camera from '../../../src/runtime/app/reader/_camera'
import * as scanner from '../../../src/runtime/app/reader/_scanner'
import {
  QrcodeStream,
  QrcodeCapture,
  QrcodeDropZone,
  useQrcodeRead,
  type QrcodeReader,
} from '../../../src/runtime/vue'

describe('reader defaults', () => {
  it('exposes formats as the only reader setting and defaults to QR codes', async () => {
    expectTypeOf<keyof NonNullable<ModuleOptions['reader']>>().toEqualTypeOf<'formats'>()

    const wrapper = await mountSuspended({
      setup() {
        const { formats } = useQrcodeRead()
        return () => formats.value.join(',')
      },
    })
    expect(wrapper.text()).toBe('qr_code')
    wrapper.unmount()
  })
})

describe('QrcodeStream', () => {
  afterEach(() => {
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

    const wrapper = mount(QrcodeStream)
    await flushPromises()

    expect(wrapper.emitted('error')).toMatchObject([[{ name: 'QrcodeReaderError', code, cause }]])
    wrapper.unmount()
  })

  it('distinguishes blocked playback from denied camera access and releases the stream', async () => {
    const cause = new DOMException('Playback blocked', 'NotAllowedError')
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
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(cause)

    const wrapper = mount(QrcodeStream)
    await flushPromises()

    expect(track.stop).toHaveBeenCalledOnce()
    expect(wrapper.emitted('error')).toMatchObject([[{ code: 'CAMERA_PLAYBACK_FAILED', cause }]])
    wrapper.unmount()
  })

  it('does not replace the default facing mode with the first listed camera', async () => {
    const front = { deviceId: 'front', kind: 'videoinput', label: 'Front' }
    const rear = { deviceId: 'rear', kind: 'videoinput', label: 'Rear' }
    const mediaDevices = Object.assign(new EventTarget(), {
      enumerateDevices: async () => [front, rear],
    })
    vi.stubGlobal('navigator', { mediaDevices })
    let reader!: QrcodeReader
    const wrapper = mount({
      setup() {
        reader = useQrcodeRead()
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
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('Unavailable'))
    const wrapper = mount(QrcodeStream, { props: { paused: true } })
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

  it('releases a camera that became available after unmount', async () => {
    const pending = Promise.withResolvers<MediaStream>()
    const getUserMedia = vi.fn<MediaDevices['getUserMedia']>(() => pending.promise)
    const stop = vi.fn<() => void>()
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
    const wrapper = await mountSuspended(QrcodeStream, { props: { paused: true } })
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

  it('reports a rejected image URL without including the URL in the message', async () => {
    const wrapper = mount(QrcodeDropZone)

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
    const wrapper = mount(QrcodeDropZone)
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

  it.each([QrcodeCapture, QrcodeDropZone])(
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
