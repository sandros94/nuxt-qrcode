<script setup lang="ts">
import { renderSVG, toDataURL } from 'nuxt-qrcode/core'

const image = toDataURL(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 3"><path fill="#008c38" d="M1 0h1v1h1v1H2v1H1V2H0V1h1z"/></svg>',
)
const src = toDataURL(renderSVG('Ticket 720', { ecc: 'H', minVersion: 3, inset: { image } }))
</script>

<template>
  <div class="not-prose my-6 flex flex-wrap justify-center gap-6">
    <figure class="grid gap-2 text-center">
      <img :src alt="Ticket 720 with an embedded image" width="240" height="240" />
      <figcaption>Embedded image</figcaption>
    </figure>
    <figure class="grid gap-2 text-center">
      <QRcode
        value="Ticket 720"
        ecc="H"
        :min-version="3"
        width="240"
        height="240"
        foreground="black"
        background="white"
        role="img"
        aria-label="Ticket 720 with a Nuxt Icon"
      >
        <template #inset="{ size }">
          <Icon
            name="lucide:heart"
            mode="svg"
            :width="size"
            :height="size"
            style="color: #cf233e"
          />
        </template>
      </QRcode>
      <figcaption>Nuxt Icon</figcaption>
    </figure>
  </div>
</template>
