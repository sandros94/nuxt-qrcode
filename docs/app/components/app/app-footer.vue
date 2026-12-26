<script setup lang="ts">
const { repository } = useAppConfig()
</script>

<template>
  <UFooter>
    <template #left><p>© {{ new Date().getFullYear() }} Sandro Circi</p></template>
    <ULink :to="`${repository}/blob/main/LICENSE`" class="text-sm">MIT License</ULink>
    <template #right>
      <ULink to="https://www.netlify.com/" class="text-sm">Hosted on Netlify</ULink>
    </template>
  </UFooter>
</template>
