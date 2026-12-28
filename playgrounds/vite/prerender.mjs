import { readFile, writeFile } from 'node:fs/promises'

import { renderToString } from 'vue/server-renderer'

import { createTicketApp } from './dist/server/main.js'

const html = await readFile('dist/index.html', 'utf8')
const markup = await renderToString(createTicketApp())
await writeFile(
  'dist/index.html',
  html.replace('<div id="app"></div>', () => `<div id="app">${markup}</div>`),
)
