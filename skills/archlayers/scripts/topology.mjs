import { footer } from './scene.mjs'

// Cluster boundaries, pale interior and a stronger glyph color.
const colors = [
  ['#789BD3', '#F2F7FF', '#2457A9'],
  ['#50A6C4', '#F0FAFC', '#097A9C'],
  ['#529D90', '#F1FAF7', '#057366'],
  ['#D99D57', '#FFFAF1', '#AB5911'],
  ['#9891D4', '#F7F5FE', '#614CAD'],
  ['#C28DA9', '#FDF6FA', '#A13768']
]

const centerX = b => b.x + b.w / 2
const centerY = b => b.y + b.h / 2
const right = b => b.x + b.w
const bottom = b => b.y + b.h
const overlaps = (a, b, pad = 0) => a.x < right(b) + pad && b.x < right(a) + pad &&
  a.y < bottom(b) + pad && b.y < bottom(a) + pad

function place(scene, groups) {
  const columns = new Map()
  groups.forEach((group, i) => {
    const col = group.column ?? i % 6
    if (!columns.has(col)) columns.set(col, [])
    columns.get(col).push(group)
  })
  const count = columns.size
  const gap = count < 5 ? 120 : count === 5 ? 94 : 72
  const w = Math.floor((scene.width - 92 - gap * (count - 1)) / count)
  const pad = 14
  const top = scene.top + 28
  const horizontal = w > 400
  const inner = w - 2 * pad
  const cardStyle = item => ({
    id: item.id, text: item.name, icon: item.icon, iconSize: 44,
    size: 20, bold: true, note: item.note, noteSize: 16, noteColor: '#49617A',
    direction: horizontal ? 'horizontal' : 'vertical',
    fill: '#FFFFFF', radius: 10, stroke: '#D6E1ED', sw: 1.3
  })
  const stacks = [...columns.keys()].sort((a, b) => a - b).map(k => columns.get(k).map(group => {
    const header = 37 + scene.needed({ text: group.name, size: 21, bold: true }, inner)
    const heights = group.items.map(item =>
      Math.max(horizontal ? 92 : 125, scene.needed(cardStyle(item), inner) + 39))
    const height = header + heights.reduce((a, b) => a + b) + 68 * (heights.length - 1) + 18
    return { group, height, heights, header }
  }))
  const stackHeights = stacks.map(stack => stack.reduce((h, s) => h + s.height + 26, -26))
  const height = Math.max(...stackHeights)
  const nodes = new Map()
  const obstacles = []

  stacks.forEach((stack, i) => {
    const x = Math.round((scene.width - count * w - (count - 1) * gap) / 2) + i * (w + gap)
    const [stroke, fill, ink] = colors[i]
    let y = top
    for (const { group, header, heights, height: minimum } of stack) {
      const extra = (height - stackHeights[i]) / stack.length
      const h = minimum + extra
      scene.box({ x, y, w, h, fill, stroke, radius: 15, dashed: true, sw: 1.6 })
      const heading = { x: x + pad, y: y + 4, w: inner, h: header - 8 }
      scene.node({ ...heading, text: group.name, color: ink, size: 21, bold: true })
      obstacles.push(heading)
      let row = y + header
      const slot = extra / Math.max(1, heights.length - 1)
      group.items.forEach((item, j) => {
        const card = { x: x + pad, y: Math.round(row + (heights.length === 1 ? slot / 2 : 0)), w: inner, h: heights[j] }
        scene.node({ ...card, ...cardStyle(item), iconColor: ink })
        obstacles.push(card)
        nodes.set(item.id, { ...card, name: item.name, column: i })
        row += heights[j] + slot + 68
      })
      y += h + 26
    }
  })
  return { nodes, obstacles, gap, count, top, end: top + height }
}

// Routes bend in the gutters between columns. To skip a column, first
// intersect its free horizontal bands with those of all other skipped ones.
function passages(a, b, { obstacles, top, end }) {
  const lo = Math.min(centerX(a), centerX(b))
  const hi = Math.max(centerX(a), centerX(b))
  const blocks = obstacles.filter(n => centerX(n) > lo && centerX(n) < hi).sort((p, q) => p.y - q.y)
  const lanes = [top - 18, end + 18]
  let last = top
  for (const block of blocks) {
    if (block.y - last >= 34) lanes.push((last + block.y) / 2)
    last = Math.max(last, bottom(block))
  }
  return lanes
}

function* paths(a, b, layout) {
  const xa = centerX(a), xb = centerX(b), ya = centerY(a), yb = centerY(b)
  const distance = Math.abs(a.column - b.column)
  const offset = layout.gap / 2 + 14
  if (!distance) {
    const y1 = ya < yb ? bottom(a) : a.y, y2 = ya < yb ? b.y : bottom(b)
    const span = { x: xa, y: Math.min(y1, y2), w: 0, h: Math.abs(y1 - y2) }
    if (!layout.obstacles.some(n => overlaps(n, span))) {
      for (const dx of [0, -54, 54]) yield [[xa + dx, y1], [xa + dx, y2]]
    }
    for (const direction of [-1, 1]) {
      const x = direction === 1 ? right(a) : a.x
      const outside = direction === 1 ? a.column === layout.count - 1 : a.column === 0
      for (const dx of outside ? [36, 48] : [offset, offset - 14, offset + 14]) {
        const rail = x + direction * dx
        yield [[x, ya], [rail, ya], [rail, yb], [x, yb]]
      }
    }
    return
  }
  const sign = Math.sign(xb - xa)
  const x1 = sign > 0 ? right(a) : a.x
  const x2 = sign > 0 ? b.x : right(b)
  const rails = [offset, offset - 14, offset + 14]
  // A rising or falling line leaves a spare port for a straight link,
  // keeping asynchronous events distinct from adjacent data paths.
  const shift = dy => Math.sign(dy) * Math.min(28, Math.abs(dy) * 0.25)
  if (distance === 1) {
    if (ya === yb) {
      for (const dy of [0, -34, 34]) yield [[x1, ya + dy], [x2, yb + dy]]
      return
    }
    for (const dx of rails) {
      const x = x1 + sign * dx
      const y1 = ya + shift(yb - ya), y2 = yb + shift(ya - yb)
      yield [[x1, y1], [x, y1], [x, y2], [x2, y2]]
    }
  } else {
    for (const y of passages(a, b, layout)) {
      for (const dx of rails) {
        const x = x1 + sign * dx, z = x2 - sign * dx
        const y1 = ya + shift(y - ya), y2 = yb + shift(y - yb)
        const start = y1 === y ? [] : [[x, y1], [x, y]]
        const finish = y2 === y ? [] : [[z, y], [z, y2]]
        yield [[x1, y1], ...start, ...finish, [x2, y2]]
      }
    }
  }
}

function segments(points) {
  return points.slice(1).map(([x, y], index) => {
    const [x0, y0] = points[index]
    return { x: Math.min(x, x0), y: Math.min(y, y0), w: Math.abs(x - x0), h: Math.abs(y - y0) }
  })
}

function cost(steps, used) {
  let total = 0
  for (const step of steps) {
    total += step.w + step.h + 22
    for (const line of used) {
      if (overlaps(step, line, 3)) total += (!!step.h === !!line.h) ? 95 : 18
    }
  }
  return total
}

// Prefer a centered label on a long run, away from intersections. If the
// full text cannot fit, preserve the relationship in a caption below.
function label(scene, link, steps, occupied, others, color, edge) {
  const w = Math.ceil(scene.measure(link.label, 16, true)) + 20
  const h = 28
  for (const segment of [...steps].sort((a, b) => (b.w || b.h) - (a.w || a.h))) {
    for (const pos of [0.5, 0.35, 0.65]) {
      const box = { x: segment.x + pos * segment.w - w / 2, y: segment.y + pos * segment.h - h / 2, w, h }
      const inset = Math.min(pos, 1 - pos)
      if ((segment.w ? segment.w * inset - w / 2 : segment.h * inset - h / 2) < 13) continue
      if (box.x < 12 || right(box) > scene.width - 12) continue
      if (occupied.some(n => overlaps(n, box, 4)) || others.some(l => overlaps(l, box, 5))) continue
      // Draw.io locates a label along a connector on a scale from -1 to +1.
      const length = parts => parts.reduce((d,p) => d+p.w+p.h, 0)
      const index = steps.indexOf(segment)
      const [x,y] = edge.points[index]
      const offset = Math.abs(box.x+w/2-x)+Math.abs(box.y+h/2-y)
      edge.labelX = 2*(length(steps.slice(0,index))+offset)/length(steps)-1
      edge.label = link.label
      scene.node({ ...box, edgeText:true, text: link.label, size: 16, bold: true, color, radius: 6, fill: '#FFFFFF' })
      occupied.push(box)
      return true
    }
  }
  return false
}

export function topology(scene, spec) {
  const layout = place(scene, spec.groups)
  const { nodes, obstacles, end } = layout
  const lines = []
  const routes = spec.links.map(link => {
    const a = nodes.get(link.from), b = nodes.get(link.to)
    const color = link.dashed ? '#B55D13' : '#365F92'
    let best = Infinity, points, steps
    for (const candidate of paths(a, b, layout)) {
      const parts = segments(candidate)
      const score = cost(parts, lines)
      if (score < best) {
        points = candidate
        steps = parts
        best = score
      }
    }
    lines.push(...steps)
    scene.edge({ from: link.from, to: link.to, points, color, sw: 2.5, dashed: !!link.dashed })
    return { link, steps, color, edge:scene.shapes.at(-1) }
  })

  let y = end + 42
  for (const { link, steps, color, edge } of routes) {
    if (!link.label) continue
    const others = lines.filter(l => !steps.includes(l))
    if (label(scene, link, steps, obstacles, others, color, edge)) continue
    const text = nodes.get(link.from).name + ' → ' + nodes.get(link.to).name + '  ·  ' + link.label
    const h = 12 + 21 * scene.wrap(text, scene.width - 120, 16, false).length
    scene.node({ x: 46, y, w: scene.width - 92, h, text, size: 16, color, align: 'left' })
    y += h
  }
  const flowLabel = spec.flowLabel ?? (/\p{Script=Han}/u.test(spec.title) ? '流程' : 'Flow')
  scene.height = footer(scene, spec.flow, y, flowLabel)
}
