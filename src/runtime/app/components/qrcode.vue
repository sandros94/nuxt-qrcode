<script setup lang="ts">
import type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
import { computed } from 'vue'

import { renderSVGParts, type QRcodeOptions } from '../../core/svg/render'
import { useMatrix } from '../encoding'

export interface QRcodeProps extends Omit<QRcodeOptions, 'onEncoded'> {
  value: QrCodeGenerateData
  width?: number | string
  height?: number | string
  preserveAspectRatio?: string
}

export interface QRcodeEmits {
  encoded: [qr: QrCodeGenerateResult]
}

const props = withDefaults(defineProps<QRcodeProps>(), { invert: undefined, boostEcc: undefined })
const emit = defineEmits<QRcodeEmits>()
const onEncoded = (qr: QrCodeGenerateResult) => emit('encoded', qr)
const { matrix, style } = useMatrix(
  () => props.value,
  () => ({ ...props, onEncoded }),
)
const svg = computed(() => renderSVGParts(matrix.value, style.value))
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    :width="width"
    :height="height"
    :preserveAspectRatio="preserveAspectRatio"
    :viewBox="`0 0 ${svg.size} ${svg.size}`"
    v-html="svg.body"
  />
</template>
