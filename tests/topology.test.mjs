import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalize } from '../skills/archlayers/scripts/model.mjs'
import { Scene } from '../skills/archlayers/scripts/scene.mjs'
import { topology } from '../skills/archlayers/scripts/topology.mjs'

function onBoundary([px, py], { x, y, w, h }) {
  return ((px === x || px === x + w) && py >= y && py <= y + h) ||
    ((py === y || py === y + h) && px >= x && px <= x + w)
}

function checkRoutes(input) {
  const spec = normalize(input)
  assert.equal(spec.template, 'topology')
  const scene = new Scene(spec)
  topology(scene, spec)
  const nodes = new Map(scene.shapes.filter(s => s.kind === 'node').map(n => [n.id, n]))
  const services = spec.groups.flatMap(g => g.items.map(item => nodes.get(item.id)))
  const edges = scene.shapes.filter(s => s.kind === 'edge' && s.from)
  const labels = [...nodes.values()].map(n => n.text.replaceAll('\n', ''))
  assert.equal(edges.length, input.links.length)

  for (const [i, { from, to, label, dashed }] of input.links.entries()) {
    const edge = edges[i]
    assert.deepEqual([edge.from, edge.to, edge.dashed], [from, to, !!dashed])
    assert.ok(onBoundary(edge.points[0], nodes.get(from)))
    assert.ok(onBoundary(edge.points.at(-1), nodes.get(to)))
    if (label) {
      const index = labels.findIndex(text => text === label || text.endsWith(' ' + label))
      assert.ok(index >= 0, 'Missing line label or caption: ' + label)
      labels.splice(index, 1)
    }

    for (let j = 1; j < edge.points.length; j++) {
      const [x, y] = edge.points[j - 1], [u, v] = edge.points[j]
      assert.notEqual(x === u, y === v, 'Each segment moves along exactly one axis')
      for (const card of services) {
        const crosses = Math.min(x, u) < card.x + card.w && Math.max(x, u) > card.x &&
          Math.min(y, v) < card.y + card.h && Math.max(y, v) > card.y
        assert.ok(!crosses, from + ' → ' + to + ' crosses ' + card.id)
      }
    }
  }
  return nodes
}

test('storefront routes around the cache and keeps async event labels', () => {
  const file = new URL('../examples/topology/input.json', import.meta.url)
  checkRoutes(JSON.parse(readFileSync(file, 'utf8')))
})

test('column hints can reorder and stack clusters, including reverse calls', () => {
  const nodes = checkRoutes({
    title: 'Telemetry',
    groups: [
      { name: 'Archive', column: 5, items: [{ id: 'db', name: 'Database' }] },
      { name: 'Read', column: 2, items: [{ id: 'api', name: '查询 API' }] },
      { name: 'Edge', column: 0, items: [{ id: 'proxy', name: 'Proxy' }] },
      { name: 'Write', column: 2, items: [{ id: 'log', name: 'Logger' }] }
    ],
    links: [
      { from: 'db', to: 'proxy', label: 'Snapshot' },
      { from: 'api', to: 'log', label: '异步写入跨区域审计日志和指标', dashed: true }
    ]
  })
  assert.ok(nodes.get('proxy').x < nodes.get('api').x && nodes.get('api').x < nodes.get('db').x)
  assert.equal(nodes.get('api').x, nodes.get('log').x)
  assert.ok(nodes.get('api').y < nodes.get('log').y)
})

test('renaming a service preserves all incoming and outgoing connections', () => {
  const gateway = { id: 'gateway', name: '网关' }
  const input = {
    title: '登录服务',
    groups: [
      { name: '入口', items: [{ id: 'client', name: 'App' }] },
      { name: '接入', items: [gateway] },
      { name: '后台', items: [{ id: 'auth', name: '身份认证' }] }
    ],
    links: [{ from: 'client', to: 'gateway' }, { from: 'gateway', to: 'auth' }]
  }
  checkRoutes(input)
  gateway.name = '企业统一接入网关与多租户访问控制服务'
  assert.equal(checkRoutes(input).get('gateway').text.replaceAll('\n', ''), gateway.name)
})

test('ordinary flows use a localized heading and keep explicit labels', () => {
  const groups = [{ name: 'Shop', items: [{ id: 'store', name: 'Store' }] }]
  for (const [title, flow, expected] of [
    ['交易', ['下单', '支付', '发货'], '流程'],
    ['Checkout', ['Order', 'Pay', 'Ship'], 'Flow']
  ]) {
    for (const flowLabel of [undefined, 'CI/CD', 'Order status']) {
      const spec = normalize({ title, groups, flow, flowLabel })
      const scene = new Scene(spec)
      topology(scene, spec)
      const labels = scene.shapes.filter(n => n.kind === 'node' && n.text)
        .map(n => n.text.replaceAll('\n', ' '))
      assert.deepEqual(labels.slice(-4), [flowLabel ?? expected, ...flow])
    }
  }
})
