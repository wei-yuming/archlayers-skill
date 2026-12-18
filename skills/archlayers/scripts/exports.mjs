import { iconSvg, notice } from './icons.mjs'

const escape = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&apos;')
const encoded = value => Buffer.from(value, 'utf8').toString('base64')
const number = n => Math.round(n * 100) / 100
const lineCount = value => value ? value.split('\n').length : 0

// Keep the icon in the same mxCell as its editable label. mxLabel adds 5 to
// its spacing for images. Compensate each text inset independently.
function imageStyle(node, scene) {
  const { text, note, size, noteSize, icon, iconColor, iconSize, w, h } = node
  if (!icon) return 'spacing=0;'
  const vertical = node.direction === 'vertical'
  const hasLabel = !!(text || note)
  const gap = hasLabel ? 8 : 0
  const textHeight = 1.2 * (lineCount(text) * size + lineCount(note) * noteSize)
  const width = (s, px, bold) => s ? Math.max(...s.split('\n').map(line =>
    scene.measure ? scene.measure(line, px, bold) : [...line].reduce((w, c) => w + (c.charCodeAt(0) > 255 ? 1 : 0.58) * px, 0)
  )) : 0
  const textWidth = Math.max(node.textWidth ?? width(text, size, node.bold), node.noteWidth ?? width(note, noteSize, false))
  const position = vertical ? (h - iconSize - gap - textHeight) / 2
    : node.align === 'left' ? 8 : (w - iconSize - gap - textWidth) / 2
  const spacing = number(Math.max(0, position) - 5)
  const dx = vertical ? 0 : iconSize + gap + (node.align === 'left' ? 8 : 0)
  const dy = vertical ? iconSize + gap : 0
  // Draw.io restores the omitted ";base64" marker on load. An actual
  // semicolon would split the image payload into two style declarations.
  const image = encoded(iconSvg(icon, iconColor, iconSize))
  return `shape=label;image=data:image/svg+xml,${image};imageWidth=${iconSize};imageHeight=${iconSize};` +
    `imageAlign=${vertical || !hasLabel ? 'center' : 'left'};imageVerticalAlign=${vertical && hasLabel ? 'top' : 'middle'};` +
    `spacing=${spacing};spacingLeft=${dx - spacing};spacingRight=${-spacing};` +
    `spacingTop=${dy - spacing};spacingBottom=${-spacing};`
}

function vertex(n, scene) {
  const { x, y, w, h, radius, note, text = '' } = n
  // Labels with notes use draw.io's rich text mode. Escape user text once
  // for that HTML layer, then escape the entire value for its XML attribute.
  const richText = s => escape(s).replaceAll('\n', '<br>')
  const value = note
    ? richText(text) + `<div style="font-weight:normal;font-size:${n.noteSize}px;color:${n.noteColor}">${richText(note)}</div>`
    : text
  const style = `rounded=${radius ? 1 : 0};absoluteArcSize=1;arcSize=${radius * 2};` +
    `fillColor=${n.fill};strokeColor=${n.stroke};strokeWidth=${n.sw};dashed=${n.dashed ? 1 : 0};` +
    `whiteSpace=wrap;html=${note ? 1 : 0};align=${n.align};verticalAlign=middle;` +
    `fontSize=${n.size};fontColor=${n.color};fontStyle=${n.bold ? 1 : 0};` + imageStyle(n, scene)
  return `<mxCell id="n-${escape(n.id)}" vertex="1" parent="1" value="${escape(value).replaceAll('\n', '&#10;')}" style="${escape(style)}">` +
    `<mxGeometry x="${number(x)}" y="${number(y)}" width="${number(w)}" height="${number(h)}" as="geometry"/></mxCell>`
}

function point([x, y], role) {
  return `<mxPoint x="${number(x)}" y="${number(y)}"${role ? ' as="' + role + '"' : ''}/>`
}

function anchor(node, [x, y], prefix) {
  const relative = (v, length) => Math.max(0, Math.min(1, number(v / length)))
  return `${prefix}X=${relative(x - node.x, node.w)};${prefix}Y=${relative(y - node.y, node.h)};${prefix}Perimeter=0;`
}

function edge(e, i, nodes) {
  const { from, to, points } = e
  const start = points[0]
  const end = points.at(-1)
  const bends = points.slice(1, -1)
  let style = `noEdgeStyle=1;rounded=1;strokeColor=${e.color};strokeWidth=${e.sw};` +
    `dashed=${e.dashed ? 1 : 0};startArrow=none;endArrow=${e.arrow ? 'block' : 'none'};`
  if (e.label) style += 'html=0;fontSize=16;fontStyle=1;labelBackgroundColor=#FFFFFF;fontColor='+e.color+';'
  let terminals = ''
  let geometry = ''
  // Relative anchors make the wire follow a moved service. Standalone
  // arrows (such as a flow ribbon) use absolute endpoints instead.
  if (from) {
    terminals += ` source="n-${escape(from)}"`
    style += anchor(nodes.get(from), start, 'exit')
  } else geometry += point(start, 'sourcePoint')
  if (to) {
    terminals += ` target="n-${escape(to)}"`
    style += anchor(nodes.get(to), end, 'entry')
  } else geometry += point(end, 'targetPoint')
  if (bends.length) geometry += '<Array as="points">' + bends.map(p => point(p)).join('') + '</Array>'
  return `<mxCell id="e-${i}" parent="1" edge="1" value="${escape(e.label ?? '')}"${terminals} style="${escape(style)}">` +
    `<mxGeometry x="${number(e.labelX ?? 0)}" relative="1" as="geometry">${geometry}</mxGeometry></mxCell>`
}

export function drawio(scene) {
  const { title, width, height, shapes } = scene
  const nodes = new Map(shapes.filter(s => s.kind === 'node').map(n => [n.id, n]))
  const cells = shapes.filter(s => !s.edgeText).map((s, i) => s.kind === 'edge' ? edge(s, i, nodes) : vertex(s, scene))
  // XML comments forbid adjacent hyphens, including the license separator.
  const license = notice.replace(/-{2,}/g, run => [...run].join(' '))
  return `<mxfile host="app.diagrams.net">
<!-- ${license} -->
<diagram id="archlayers" name="${escape(title)}">
<mxGraphModel grid="0" page="1" pageWidth="${width}" pageHeight="${height}" background="#ffffff" adaptiveColors="none">
<root><mxCell id="0"/><mxCell id="1" parent="0"/>
${cells.join('\n')}
</root></mxGraphModel></diagram></mxfile>\n`
}

// This function is serialized into the offline viewer. Keep it self-contained.
function viewer() {
  const stage = document.querySelector('main')
  const image = document.querySelector('img')
  const zoom = document.getElementById('zoom')
  const pointers = new Map()
  let x, y, scale, fitScale

  function render() {
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale
    // Keep a strip of the drawing in reach after dragging.
    x = Math.min(stage.clientWidth - 40, Math.max(40 - w, x))
    y = Math.min(stage.clientHeight - 40, Math.max(40 - h, y))
    image.style.width = w + 'px'
    image.style.left = x + 'px'
    image.style.top = y + 'px'
    zoom.textContent = Math.round(scale * 100) + '%'
  }

  function fit() {
    if (!image.naturalWidth) return
    const margin = stage.clientWidth < 600 ? 16 : 48
    const w = stage.clientWidth, h = stage.clientHeight
    fitScale = Math.max(0.001, Math.min((w - margin) / image.naturalWidth, (h - margin) / image.naturalHeight))
    scale = fitScale
    x = (w - image.naturalWidth * scale) / 2
    y = (h - image.naturalHeight * scale) / 2
    render()
    image.hidden = false
  }

  function magnify(target, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) {
    if (!scale) return
    const next = Math.max(Math.min(0.25, fitScale / 2), Math.min(Math.max(6, 4 * fitScale), target))
    x = cx + (x - cx) * next / scale
    y = cy + (y - cy) * next / scale
    scale = next
    render()
  }

  function gesture() {
    const [a, b = a] = pointers.values()
    return [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y)]
  }

  stage.onpointerdown = e => {
    if (e.button !== 0 || pointers.size >= 2 || !scale) return
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
  }
  stage.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return
    const [ax, ay, distance] = gesture()
    pointers.set(e.pointerId, e)
    const [bx, by, next] = gesture()
    x += bx - ax
    y += by - ay
    const rect = stage.getBoundingClientRect()
    if (distance > 1 && next > 1) magnify(scale * next / distance, bx - rect.left, by - rect.top)
    else render()
  }
  stage.onlostpointercapture = stage.onpointerup = stage.onpointercancel = e => pointers.delete(e.pointerId)
  stage.addEventListener('wheel', e => {
    e.preventDefault()
    const rect = stage.getBoundingClientRect()
    const delta = e.deltaY * (e.deltaMode === 0 ? 1 : 16)
    magnify(scale * Math.exp(-Math.max(-100, Math.min(100, delta)) / 400),
      e.clientX - rect.left, e.clientY - rect.top)
  }, { passive: false })
  document.getElementById('minus').onclick = () => magnify(scale / 1.25)
  document.getElementById('plus').onclick = () => magnify(scale * 1.25)
  document.getElementById('fit').onclick = fit
  document.getElementById('save').href = image.src
  zoom.onclick = () => magnify(1)
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !scale) return
    switch (e.key) {
      case '+': case '=': magnify(scale * 1.25); break
      case '-': magnify(scale / 1.25); break
      case '0': fit(); break
      case 'ArrowUp': y += 60; break
      case 'ArrowDown': y -= 60; break
      case 'ArrowLeft': x += 60; break
      case 'ArrowRight': x -= 60; break
      default: return
    }
    e.preventDefault()
    render()
  })
  window.addEventListener('resize', fit)
  if (image.complete) fit()
  else image.onload = fit
}

export function html(svg, title) {
  const zh = /\p{Script=Han}/u.test(title)
  const name = escape(title)
  const label = zh
    ? ['缩小 (−)', '原始尺寸', '放大 (+)', '适应窗口 (0)', '保存 SVG', '拖动或使用方向键平移，滚轮或双指缩放，按 0 查看全图']
    : ['Zoom out (−)', 'Actual size', 'Zoom in (+)', 'Fit to window (0)', 'Save SVG', 'Drag or use arrows to pan, scroll or pinch to zoom, press 0 to fit']
  // Rendering SVG as an image isolates its DOM and keeps diagram text out of
  // the script context. Only the title is inserted into the surrounding HTML.
  return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${name} · ArchLayers</title>
<style>
* { box-sizing: border-box }
body { margin: 0; height: 100vh; height: 100dvh; display: flex; flex-direction: column; color: #162843; font: 14px system-ui,sans-serif }
header, nav, a, button { display: flex; align-items: center }
header { padding: 12px 22px; gap: 12px; border-bottom: 1px solid #dfe5ed }
svg { display: block; flex: none; width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.8 }
header > svg { width: 26px; height: 26px; color: #275ee4 }
h1 { flex: 1; margin: 0; font-size: 16px; font-weight: 620; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
nav { gap: 2px }
a, button { cursor: pointer; background: none; border: none; font: inherit; color: #344765; border-radius: 7px; height: 34px; justify-content: center; padding: 0 8px }
button:hover { background: #eff4fc; color: #1541c3 }
a { background: #2456cf; color: white; text-decoration: none; margin-left: 8px; padding: 0 12px; gap: 6px; font-size: 13px; font-weight: 600 }
a:hover { background: #1744b1 }
:focus-visible { outline: 2px solid #6595ff; outline-offset: -2px }
#zoom { min-width: 64px; font-variant-numeric: tabular-nums }
main { flex: 1; position: relative; overflow: hidden; user-select: none; touch-action: none; cursor: grab; background: #eff3f9 }
main:active { cursor: grabbing }
img { position: absolute; background: #fff; box-shadow: 0 2px 20px #24427715; pointer-events: none }
@media(max-width: 640px) {
  header { padding: 8px 10px; gap: 6px } header > svg { display: none }
  h1 { font-size: 14px } a { margin-left: 2px } a span { display: none }
  #zoom { padding: 0; min-width: 46px; font-size: 13px }
}
</style>
</head>
<body>
<header>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17"/></svg>
  <h1 title="${name}">${name}</h1>
  <nav>
    <button id="minus" aria-label="${label[0]}" title="${label[0]}"><svg viewBox="0 0 24 24"><path d="M4 12H20"/></svg></button>
    <button id="zoom" title="${label[1]}" aria-label="${label[1]}">100%</button>
    <button id="plus" aria-label="${label[2]}" title="${label[2]}"><svg viewBox="0 0 24 24"><path d="M4 12H20 M12 4V20"/></svg></button>
    <button id="fit" aria-label="${label[3]}" title="${label[3]}"><svg viewBox="0 0 24 24"><path d="M3 9V4H9 M15 4H21V9 M3 15V20H9 M15 20H21V15"/><rect x="7" y="8" width="10" height="8" rx="1"/></svg></button>
    <a id="save" download="architecture.svg" aria-label="${label[4]}" title="${label[4]}"><svg viewBox="0 0 24 24"><path d="M12 3V15 M7 10L12 15 17 10 M4 16V20H20V16"/></svg><span>SVG</span></a>
  </nav>
</header>
<main tabindex="0" aria-label="${label[5]}">
  <img hidden alt="${name}" draggable="false" src="data:image/svg+xml;base64,${encoded(svg)}">
</main>
<script>(${viewer.toString()})()</script>
</body>
</html>
`
}
