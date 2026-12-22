import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const skill = new URL('../skills/archlayers/', import.meta.url)
const script = new URL('scripts/render.mjs', skill)
const input = fileURLToPath(new URL('../examples/en/cloud/input.json', import.meta.url))

function node(...args) {
  const result = spawnSync(process.execPath, args, { encoding: 'utf8' })
  if (result.error) throw result.error
  return result
}

for (const linked of [false, true]) {
  test('CLI checks, reports missing input and exports via ' + (linked ? 'a symlink' : 'a normal path'), async t => {
    const dir = await mkdtemp(join(tmpdir(), 'archlayers-cli-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const link = join(dir, 'skill link')
    if (linked) await symlink(fileURLToPath(skill), link, process.platform === 'win32' ? 'junction' : 'dir')
    const entry = linked ? join(link, 'scripts', 'render.mjs') : fileURLToPath(script)

    const check = node(entry, input, '--check')
    assert.equal(check.status, 0, check.stderr)
    assert.match(check.stdout, /^cloud \d+×\d+ OK/m)
    const missing = node(entry, join(dir, 'missing.json'), '--check')
    assert.equal(missing.status, 1)
    assert.match(missing.stderr, /ArchLayers: .*missing\.json/)

    const render = node(entry, input, '--out', dir, '--formats', 'svg,json')
    assert.equal(render.status, 0, render.stderr)
    assert.match(await readFile(join(dir, 'architecture.svg'), 'utf8'), /^<svg /)
    assert.equal(JSON.parse(await readFile(join(dir, 'architecture.json'), 'utf8')).template, 'cloud')
  })
}

test('importing the renderer does not run the CLI', () => {
  const result = node('--input-type=module', '-e', 'import ' + JSON.stringify(script.href), 'unrelated-argument')
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout + result.stderr, '')
})

test('CLI version, help and lockfile agree with package.json', async () => {
  const manifest = JSON.parse(await readFile(new URL('package.json', skill), 'utf8'))
  const lock = JSON.parse(await readFile(new URL('package-lock.json', skill), 'utf8'))
  assert.equal(lock.version, manifest.version)
  assert.equal(lock.packages[''].version, manifest.version)
  for (const flag of ['--version', '--help']) {
    const result = node(fileURLToPath(script), flag)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout.split('\n')[0], 'ArchLayers ' + manifest.version)
  }
})
