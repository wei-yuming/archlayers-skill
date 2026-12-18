import { readFile, writeFile } from 'node:fs/promises'
import { browserForPng, generate } from '../skills/archlayers/scripts/render.mjs'
import { templates } from '../skills/archlayers/scripts/model.mjs'

const browser = await browserForPng()
try {
  // Keep the original Chinese paths stable for existing links.
  for (const prefix of ['', 'en/']) {
    for (const name of templates) {
      const folder = new URL(prefix + name + '/', import.meta.url)
      const source = JSON.parse(await readFile(new URL('input.json', folder), 'utf8'))
      const { template, scene, data } = await generate(source, undefined, browser)
      if (template !== name) throw Error('Expected ' + name + ', got ' + template)
      for (const [type, bytes] of Object.entries(data)) {
        await writeFile(new URL('architecture.' + type, folder), bytes)
      }
      console.log(prefix + template, scene.width, scene.height)
    }
  }
} finally {
  await browser.close()
}
