import { readFile,writeFile } from 'node:fs/promises'
import { browserForPng, generate } from '../skills/archlayers/scripts/render.mjs'
import { templates } from '../skills/archlayers/scripts/model.mjs'

const browser=await browserForPng()
try {
  for (const name of templates) {
    const file=suffix=>new URL(name+'/'+suffix,import.meta.url)
    const source=JSON.parse(await readFile(file('input.json'),'utf8'))
    const {template,scene,data}=await generate(source,undefined,browser)
    if(template!==name) throw Error('Expected '+name+', got '+template)
    for(const [type,bytes] of Object.entries(data))
      await writeFile(file('architecture.'+type),bytes)
    console.log(template,scene.width,scene.height)
  }
} finally {await browser.close()}
