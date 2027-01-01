<script setup lang="ts">
import type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
import type { VNode } from 'vue'

import type { QRcodeInsetContext } from '../../core/inset'
import { renderSVGParts, type QRcodeOptions } from '../../core/svg/render'
import { computedResult, useMatrix } from '../encoding'

export interface QRcodeProps extends Omit<QRcodeOptions, 'onEncoded'> {
  value: QrCodeGenerateData
  width?: number | string
  height?: number | string
  preserveAspectRatio?: string
}

export interface QRcodeEmits {
  encoded: [qr: QrCodeGenerateResult]
}

export interface QRcodeSlots {
  /** SVG content fitted to the centered cutout instead of the configured image or callback. */
  inset?: (props: QRcodeInsetContext) => VNode[]
}

defineSlots<QRcodeSlots>()
const props = withDefaults(defineProps<QRcodeProps>(), {
  invert: undefined,
  boostEcc: undefined,
  inset: undefined,
})
const emit = defineEmits<QRcodeEmits>()
const { matrix, style } = useMatrix(() => props.value, {
  options: () => props,
  encoded: (qr) => emit('encoded', qr),
})
const svg = computedResult(() => renderSVGParts(matrix.value, style.value))
const slotted = computedResult(() => {
  const options = style.value
  const inset = options.inset ?? options.template?.inset
  if (inset === false) return undefined

  const { modules, padding } = inset ?? {}
  return renderSVGParts(matrix.value, { ...options, inset: { modules, padding } })
})
const attributes = computedResult(() => ({
  xmlns: 'http://www.w3.org/2000/svg',
  width: props.width,
  height: props.height,
  preserveAspectRatio: props.preserveAspectRatio,
  viewBox: `0 0 ${matrix.value.size} ${matrix.value.size}`,
}))
</script>

<template>
  <svg v-if="$slots.inset && slotted?.inset" v-bind="attributes">
    <g v-html="slotted.body" />
    <svg
      :x="slotted.inset.offset"
      :y="slotted.inset.offset"
      :width="slotted.inset.side"
      :height="slotted.inset.side"
      overflow="hidden"
    >
      <slot name="inset" :size="slotted.inset.side" />
    </svg>
  </svg>
  <svg v-else v-bind="attributes" v-html="svg.body" />
</template>
