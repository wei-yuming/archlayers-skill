import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { chromium } from 'playwright-core'
import { Scene, svg, font } from './scene.mjs'
import { normalize, templates } from './model.mjs'
import { topology } from './topology.mjs'
import { layers } from './layers.mjs'
import { drawio, html } from './exports.mjs'

const types=['svg','png','html','json','drawio']
const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
const help = [
  'ArchLayers ' + version,
  'node scripts/render.mjs INPUT.json [--out DIR] [--template NAME]',
  '  --formats svg,png,html,json,drawio  (default all)',
  '  --template auto|'+templates.join('|'),
  '  --check    Validate the source and layout without writing files.',
  '  --version  Print the installed version.',
  '  --force    Replace the selected architecture.* outputs in DIR.',
  '  --out      Output directory. Defaults to ./out.',
  'Set ARCHLAYERS_CHROME to a Chrome or Chromium executable for PNG.'
].join('\n')

export async function browserForPng() {
  const paths=[
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
    ...[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA]
      .filter(Boolean).map(p=>resolve(p,'Google/Chrome/Application/chrome.exe'))
  ]
  const executablePath=process.env.ARCHLAYERS_CHROME||paths.find(p=>existsSync(p))
  try {
    return await chromium.launch({executablePath,headless:true,chromiumSandbox:true})
  } catch (e) {
    throw Error('Cannot launch Chromium. Install Chrome or set ARCHLAYERS_CHROME. '+
      'For browser-free output use --formats svg,html,json,drawio. '+e.message.split('\n')[0])
  }
}

export function layout(spec, widths) {
  const scene=new Scene(spec,widths)
  if(spec.template==='topology') topology(scene,spec)
  else layers(scene,spec)
  if (scene.height>12000) throw Error('Diagram too tall. Split it by subsystem.')
  return scene
}

async function measure(page, spec) {
  return page.evaluate(({chars,font})=>{
    const ctx=document.createElement('canvas').getContext('2d')
    return [400,600].map(weight=>{
      ctx.font=weight+' 100px '+font
      return Object.fromEntries(chars.map(c=>[c, ctx.measureText(c).width/100]))
    })
  },{chars:[...new Set(JSON.stringify(spec))],font})
}

async function png(page, scene, markup) {
  await page.setViewportSize({width:scene.width,height:scene.height})
  await page.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:0}body>svg{display:block}</style>'+markup)
  const errors=await page.evaluate(async bounds=>{
    await document.fonts.ready
    const issues=[], labels=[]
    for (const text of document.querySelectorAll('text')) {
      const b=text.getBoundingClientRect()
      const {x,y,w,h}=bounds[text.parentElement.dataset.id]
      if (b.left<x-2 || b.right>x+w+2 || b.top<y-3 || b.bottom>y+h+3)
        issues.push('overflow at '+text.textContent)
      for(const a of labels) {
        if (a.right>b.left+1 && b.right>a.left+1 && a.bottom>b.top+2 && b.bottom>a.top+2)
          issues.push('overlap at '+text.textContent)
      }
      labels.push(b)
    }
    return issues
  },Object.fromEntries(scene.shapes.filter(n=>n.kind==='node').map(n=>[n.id,n])))
  if(errors.length) throw Error('Layout check failed: '+errors.slice(0,4).join(', '))
  // Rasterize one full SVG at the desired resolution. A high-DPI screenshot
  // may duplicate compositor tiles when a browser window changes size.
  const url = await page.evaluate(async ({width,height}) => {
    const canvas = document.createElement('canvas')
    canvas.width = width*2
    canvas.height = height*2
    const root = document.querySelector('body > svg').cloneNode(true)
    root.setAttribute('width',canvas.width)
    root.setAttribute('height',canvas.height)
    const blob = new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'})
    const img = new Image()
    img.src = URL.createObjectURL(blob)
    try {
      await img.decode()
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      return canvas.toDataURL('image/png')
    } finally { URL.revokeObjectURL(img.src) }
  },{width:scene.width,height:scene.height})
  if(!url.startsWith('data:image/png;base64,')) throw Error('PNG too large. Split the view.')
  return Buffer.from(url.split(',')[1], 'base64')
}

export async function generate(raw, formats=types, browser) {
  const spec=normalize(raw)
  const page=browser && await browser.newPage({offline:true})
  try {
    const scene=layout(spec,page ? await measure(page,spec) : undefined)
    const markup=svg(scene)
    const data = {}
    for (const format of formats) {
      if (format==='svg') data.svg=markup
      if (format==='html') data.html=html(markup,spec.title)
      if (format==='json') data.json=JSON.stringify({...raw,template:spec.template},null,2)+'\n'
      if (format==='drawio') data.drawio=drawio(scene)
      if (format==='png') data.png=await png(page,scene,markup)
    }
    return {data,scene,template:spec.template}
  } finally {
    if (page) await page.close()
  }
}

export async function run(argv) {
  const {values,positionals}=parseArgs({args:argv,allowPositionals:true,options:{
    out:{type:'string',short:'o',default:'out'},template:{type:'string'},formats:{type:'string'},
    force:{type:'boolean'},help:{type:'boolean',short:'h'},check:{type:'boolean'},
    version:{type:'boolean',short:'V'}
  }})
  if(values.version) return console.log('ArchLayers ' + version)
  if(values.help) return console.log(help)
  if(positionals.length!==1) throw Error(help)
  const formats=values.formats===undefined?types:[...new Set(values.formats.split(','))]
  if(formats.some(f=>!types.includes(f))) throw Error('Choose formats from '+types.join(', '))
  const file=resolve(positionals[0])
  const raw=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''))
  if(values.template!==undefined) raw.template=values.template
  const spec=normalize(raw)
  if(values.check) {
    const scene=layout(spec)
    return console.log(spec.template,scene.width+'×'+scene.height,'OK')
  }
  const dest=f=>resolve(values.out,'architecture.'+f)
  for (const f of formats) {
    if(dest(f)===file) throw Error('Use a different --out directory to preserve your source.')
    if(!values.force && existsSync(dest(f))) throw Error('Already exists: '+dest(f)+'. Choose a fresh --out or use --force.')
  }
  const browser=formats.includes('png')?await browserForPng():undefined
  try {
    const {data,scene}=await generate(raw,formats,browser)
    await mkdir(dirname(dest('svg')),{recursive:true})
    for (const f of formats) await writeFile(dest(f),data[f],{flag:values.force?'w':'wx'})
    console.log(spec.template,scene.width+'×'+scene.height,formats.join(', '),'→',resolve(values.out))
  } finally { if(browser) await browser.close() }
}

// Node 20 lacks import.meta.main. Its module URL resolves symlinks, but argv may not.
function isEntryPoint() {
  if (import.meta.main !== undefined) return import.meta.main
  const entry = process.argv[1]
  if (!entry) return false
  const here = fileURLToPath(import.meta.url)
  if (resolve(entry) === here) return true
  try {
    return realpathSync(entry) === here
  } catch {
    // Imported from an eval or stdin session with a non-file argument.
    return false
  }
}

if (isEntryPoint()) {
  run(process.argv.slice(2)).catch(e=>{ console.error('ArchLayers:',e.message); process.exitCode=1 })
}
