<script lang="ts">
import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import typescript from 'shiki/langs/typescript.mjs'
import light from 'shiki/themes/material-theme-lighter.mjs'
import dark from 'shiki/themes/material-theme-palenight.mjs'

const highlighter = createHighlighterCoreSync({
  engine: createJavaScriptRegexEngine(),
  langs: [typescript],
  themes: [light, dark],
})
</script>

<script setup lang="ts">
const props = defineProps<{ code: string }>()
const lines = computed(
  () =>
    highlighter.codeToTokens(props.code, {
      lang: 'ts',
      themes: { light: light.name, dark: dark.name },
      defaultColor: false,
    }).tokens,
)
</script>

<template>
  <pre
    class="shiki overflow-x-auto p-4 text-sm leading-6 @2xl:px-6"
    tabindex="0"
  ><code><template v-for="(line, index) in lines" :key="index">{{ index ? '\n' : '' }}<span v-for="token in line" :key="token.offset" :style="token.htmlStyle">{{ token.content }}</span></template></code></pre>
</template>

<style scoped>
span {
  color: var(--shiki-light);
  font-style: var(--shiki-light-font-style);
}
</style>
