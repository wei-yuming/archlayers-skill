import { test } from 'node:test'
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { normalize, templates } from '../skills/archlayers/scripts/model.mjs'

const root = new URL('../', import.meta.url)
const read = path => readFile(new URL(path, root), 'utf8')
const galleries = [
  { readme: 'README.md', locale: 'en', prefix: 'examples/en/' },
  { readme: 'README.zh-CN.md', locale: 'zh-CN', prefix: 'examples/' }
]

for (const { readme, locale, prefix } of galleries) {
  test(readme + ' uses matching diagrams, downloads and CLI inputs', async () => {
    const doc = await read(readme)
    const previews = [...doc.matchAll(/!\[[^\]]*\]\(([^)]+\.png)\)/g)].map(m => m[1])
    assert.deepEqual(previews.sort(), templates.map(id => prefix + id + '/architecture.png').sort())

    const folders = templates.map(id => prefix + id)
    for (const [path] of doc.matchAll(/examples\/[\w./-]+/g)) {
      if (path === 'examples/build.mjs') continue
      assert.ok(folders.some(dir => path === dir || path.startsWith(dir + '/')), path)
      await access(new URL(path, root))
    }

    for (const dir of folders) {
      const input = JSON.parse(await read(dir + '/input.json'))
      const id = dir.slice(prefix.length)
      assert.equal(normalize(input).template, id)
      assert.deepEqual(JSON.parse(await read(dir + '/architecture.json')), { ...input, template: id })
      assert.equal(/\p{Script=Han}/u.test(input.title), locale === 'zh-CN', dir)
      const html = await read(dir + '/architecture.html')
      assert.ok(html.includes('<html lang="' + locale + '">'), dir)
      const svg = await read(dir + '/architecture.svg')
      assert.ok(html.includes(Buffer.from(svg).toString('base64')), dir)
      if (locale === 'en') {
        const png = await readFile(new URL(dir + '/architecture.png', root))
        const chinese = await readFile(new URL('examples/' + id + '/architecture.png', root))
        assert.ok(!png.equals(chinese), 'Duplicate Chinese preview in ' + dir)
        for (const file of ['brief.md', 'input.json', 'architecture.svg', 'architecture.json', 'architecture.drawio']) {
          const path = dir + '/' + file
          assert.doesNotMatch(await read(path), /\p{Script=Han}/u, path)
        }
      }
    }
  })
}
