<template>
  <UContainer>
    <UInput v-model="text" />
    <USelect v-model="variant" :items="variants" />
    <img class="w-full h-full" :src="qr" alt="QR Code" />
  </UContainer>
</template>

<script setup lang="ts">
import type { SVGVariant } from 'nuxt-qrcode'
import { toDataURL } from 'nuxt-qrcode/core'

const text = ref('Hello World')
const variant = ref<SVGVariant>('pixelated')
const variants = ref(['default', 'circle', 'pixelated', 'rounded', 'dots'])

const svg = useQrcode(text, { variant })
const qr = computed(() => toDataURL(svg.value))
</script>
