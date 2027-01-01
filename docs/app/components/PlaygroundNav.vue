<template>
  <nav aria-label="Playground" class="mb-6 flex gap-2">
    <NuxtLink
      v-for="item in [
        { to: '/playground', label: 'QRcode' },
        { to: '/playground/barcodes', label: 'Barcodes' },
      ]"
      :key="item.to"
      :to="item.to"
      class="rounded-lg px-4 py-2 font-medium hover:bg-elevated"
      exact-active-class="bg-primary/10 text-primary"
      >{{ item.label }}</NuxtLink
    >
  </nav>
</template>
