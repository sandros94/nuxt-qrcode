<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import { findPageHeadline } from '@nuxt/content/utils'

definePageMeta({ layout: 'docs' })

const path = useRoute().path.replace(/\/$/, '')
const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')
const { data: page } = await useAsyncData(path, () => queryCollection('docs').path(path).first())

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const area = path.split('/')[1]
const { data: surround } = await useAsyncData(`${path}-surround`, () =>
  queryCollectionItemSurroundings('docs', path, { fields: ['description'] }).where(
    'path',
    'LIKE',
    `/${area}%`,
  ),
)
const headline = computed(() => findPageHeadline(navigation?.value, path))
const edit = `https://github.com/sandros94/nuxt-qrcode/edit/main/docs/content/${page.value.stem}.md`
const title = page.value.seo?.title || page.value.title
const description = page.value.seo?.description || page.value.description
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
</script>

<template>
  <UPage v-if="page">
    <UPageHeader :headline="headline" :title="page.title" :description="page.description" />
    <UPageBody>
      <ContentRenderer :value="page" />
      <USeparator />
      <ULink :to="edit" target="_blank" class="text-sm">Edit this page on GitHub</ULink>
      <UContentSurround :surround="surround" />
    </UPageBody>
    <template v-if="page.body.toc?.links.length" #right>
      <UContentToc title="On this page" :links="page.body.toc.links" />
    </template>
  </UPage>
</template>
