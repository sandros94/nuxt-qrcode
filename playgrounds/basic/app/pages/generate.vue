<script setup lang="ts">
import { SVG_VARIANTS, type SVGVariant } from 'nuxt-qrcode/core'

const text = ref('https://github.com/sandros94/nuxt-qrcode')
const variant = ref<SVGVariant>('default')
const radius = ref(0.5)
const invert = ref(false)
</script>

<template>
  <main>
    <h1>Generate a QR code</h1>
    <label>
      Content
      <input v-model="text" name="content" />
    </label>
    <label>
      <input v-model="invert" type="checkbox" name="invert" />
      Inverted
    </label>
    <label>
      Variant
      <select v-model="variant" name="variant">
        <option v-for="option in SVG_VARIANTS" :key="option" :value="option">
          {{ option }}
        </option>
      </select>
    </label>
    <label v-if="variant === 'dots' || variant === 'circle' || variant === 'rounded'">
      Radius
      <input v-model.number="radius" name="radius" type="range" min="0" max="1" step="0.05" />
    </label>
    <Qrcode
      role="img"
      aria-label="Generated QR code"
      :value="text"
      :variant
      :radius
      :invert
      @encoded="({ size }) => console.log(`Encoded: ${size} × ${size} modules`)"
    />
  </main>
</template>

<style scoped>
main {
  max-width: min(48rem, 90svw);
  margin: 4rem auto 0;
}

input[name='content'] {
  box-sizing: border-box;
  width: 100%;
}

svg {
  display: block;
  width: 100%;
  max-height: 80svh;
}
</style>
