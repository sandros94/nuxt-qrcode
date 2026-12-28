<script setup lang="ts">
const title = 'Generate QR codes and read barcodes'
const description =
  'Render SVG on the server or in the browser. Scan a file or use your camera without uploading an image.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
</script>

<template>
  <UContainer>
    <UPageHero
      orientation="horizontal"
      :description="description"
      :links="[
        { label: 'Get started', to: '/guide/quick-start', trailingIcon: 'i-lucide-arrow-right' },
        {
          label: 'Open playground',
          to: '/playground',
          color: 'neutral',
          variant: 'outline',
          icon: 'i-lucide-palette',
        },
      ]"
    >
      <template #title
        >Generate <span class="text-primary">QR codes</span> and read barcodes</template
      >
      <figure class="grid justify-items-center gap-5">
        <NuxtLink to="/guide/quick-start">
          <QRcode
            value="https://qrcode.s94.dev/guide/quick-start"
            :variant="{ pixel: 'rounded', marker: 'default' }"
            :border="2"
            ecc="L"
            :boost-ecc="false"
            width="320"
            height="320"
            role="img"
            aria-label="Open the quick start"
            class="block size-64 sm:size-80"
          />
        </NuxtLink>
        <figcaption class="text-sm text-muted">
          Scan with your phone to open the quick start.
        </figcaption>
      </figure>
    </UPageHero>
    <UPageGrid class="pb-20">
      <UPageCard
        title="Generate a QR code"
        description="Choose a design, add a logo and export an SVG or PNG."
        icon="i-lucide-qr-code"
        to="/qrcode"
      />
      <UPageCard
        title="Write a barcode"
        description="Create a label for a book, a piece of sheet music or a product."
        icon="i-lucide-barcode"
        to="/barcodes"
      />
      <UPageCard
        title="Scan locally"
        description="Use your camera or choose an image. The reader runs on your device."
        icon="i-lucide-scan-barcode"
        to="/reading"
      />
    </UPageGrid>
  </UContainer>
</template>
