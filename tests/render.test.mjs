import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, readFile, writeFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {xml} from '../skills/archlayers/scripts/icons.mjs'
import {normalize, templates} from '../skills/archlayers/scripts/model.mjs'
import {generate, run, layout, browserForPng} from '../skills/archlayers/scripts/render.mjs'

const example = name => new URL('../examples/'+name+'/input.json',import.meta.url)
const samples=templates.flatMap(id=>[
  {id,locale:'zh-CN',path:id},
  {id,locale:'en',path:'en/'+id}
])
const simple = {title:'Site',layers:[{name:'Clients',groups:[{items:['Web','App']}]}]}
const vectors=['json','drawio','svg','html']

function checkExports(raw,{data,scene,template},{id,locale}) {
  assert.equal(template,id)
  assert.deepEqual(JSON.parse(data.json),{...raw,template:id})
  assert.ok(data.html.includes('<html lang="'+locale+'">'))
  assert.ok(data.html.includes(Buffer.from(data.svg).toString('base64')))
  const items=new Map(raw.groups?.flatMap(g=>g.items.map(item=>[item.id,item.name])))
  for (const key of items.keys()) {
    assert.ok(data.svg.includes('data-id="'+key+'"'),key)
    assert.ok(data.drawio.includes('id="n-'+key+'" vertex="1"'),key)
  }
  const edges=scene.shapes.filter(n=>n.kind==='edge' && n.from)
  assert.equal(edges.length,raw.links?.length??0)
  for (const [i,link] of (raw.links??[]).entries()) {
    const edge=edges[i]
    assert.deepEqual([edge.from,edge.to,edge.dashed],[link.from,link.to,!!link.dashed])
    const endpoints='source="n-'+link.from+'" target="n-'+link.to+'"'
    assert.ok(data.drawio.includes('value="'+xml(edge.label??'')+'" '+endpoints),endpoints)
    if (!link.label) continue
    // Narrow routes may need a caption instead of a label on the connector.
    if (edge.label) {
      assert.equal(edge.label,link.label)
      assert.ok(Math.abs(edge.labelX)<1)
    } else {
      const caption=items.get(link.from)+' → '+items.get(link.to)+'  ·  '+link.label
      assert.ok(data.drawio.includes('value="'+xml(caption)+'"'),caption)
    }
    assert.ok(data.svg.includes(xml(link.label)),link.label)
  }
}

for (const sample of samples) {
  test(sample.locale+' '+sample.id+' auto-selection and roundtrip', async ()=>{
    const raw=JSON.parse(await readFile(example(sample.path),'utf8'))
    assert.equal(raw.template,undefined)
    const result=await generate(raw,vectors)
    checkExports(raw,result,sample)
    const {data,scene}=result
    assert.equal((await generate(JSON.parse(data.json),vectors)).data.svg,data.svg)
    assert.doesNotMatch(data.svg,/NaN|undefined|<script|<foreignObject|<image /)
    const nodes=scene.shapes.filter(n=>n.kind==='node')
    const names=nodes.map(n=>n.text.replace(/\s/g,''))
    const ids=new Set(nodes.map(n=>n.id))
    assert.equal(ids.size,nodes.length)
    assert.equal([...data.drawio.matchAll(/vertex="1"/g)].length,nodes.filter(n=>!n.edgeText).length)
    for(const n of nodes){
      assert.ok(n.x>=0&&n.y>=0&&n.x+n.w<=scene.width+.01&&n.y+n.h<=scene.height+.01,n.id)
      assert.ok(n.textWidth<=n.w && n.noteWidth<=n.w,n.text)
    }
    const spec=normalize(raw)
    const groups=spec.groups??spec.layers.flatMap(l=>l.groups)
    for (const g of groups) for (const item of g.items)
      assert.ok(names.includes(item.name.replace(/\s/g,'')),item.name)
  })
}

test('explicit view overrides language clues, flow direction is preserved',()=>{
  const src={...simple,title:'Cloud',template:'enterprise'}
  const s=normalize(src)
  assert.equal(s.template,'enterprise')
  src.layers=[{...simple.layers[0],arrow:'up'},simple.layers[0]]
  const e=layout(normalize(src)).shapes.find(n=>n.kind==='edge')
  assert.ok(e.points[0][1]>e.points[1][1])
})

test('long names and individual notes wrap in a dense Chinese/English layout',()=>{
  const name='跨区域履约管理与自动库存同步 GlobalInventorySynchronization'
  const raw={...simple,right:[{name:'管理',items:['运营中心']}],
    layers:[{name:'服务层',groups:Array.from({length:4},()=>({name:'系统',items:[{name,note:'跨区域数据一致性验证'}]}))}]}
  const nodes=layout(normalize(raw)).shapes.filter(n=>n.note)
  assert.equal(nodes.length,4)
  for (const n of nodes) {
    assert.ok(n.text.includes('\n'))
    assert.ok(n.totalH<=n.h)
    assert.equal(n.text.replace(/\s/g,''),name.replace(/\s/g,''))
  }
})

test('input validation rejects missing endpoints, ID collisions and wrong structures',()=>{
  const item={name:'Service',id:'svc'}
  const group=items=>({title:'Site',groups:[{name:'Group',items}]})
  assert.throws(()=>normalize({...group([item]),links:[{from:'svc',to:'no'}]}),/endpoint/)
  assert.throws(()=>normalize(group([item,item])),/Duplicate/)
  assert.throws(()=>normalize(group([{...item,icon:'../secret'}])),/icon/)
  assert.throws(()=>normalize({...simple,links:[]}),/without layers/)
  assert.throws(()=>normalize({...simple,template:'invalid'}),/template/)
  assert.throws(()=>normalize({...simple,title:'\x00'}),/title/)
})

test('diagram text is inert in all renderers',async()=>{
  const title='A & B </title><script>alert(1)</script>'
  const {data}=await generate({title,layers:[{name:'UI',groups:[{items:[{name:title,note:title}]}]}]},vectors)
  for(const f of ['svg','html','drawio']) {
    assert.ok(!data[f].includes('<script>alert'))
    assert.ok(data[f].includes('&lt;script&gt;'))
  }
  assert.ok(data.drawio.includes('&amp;lt;script&amp;gt;'))
})

test('render does not overwrite hand edits by default',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'archlayers-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,'architecture.drawio')
  await writeFile(file,'manual')
  const args=[example('cloud').pathname,'--out',dir,'--formats','drawio']
  await assert.rejects(run(args),/Already exists/)
  assert.equal(await readFile(file,'utf8'),'manual')
})

test('full export, HTML interactions and XML parsing', {skip:!process.env.ARCHLAYERS_BROWSER_TEST},async t=>{
  const browser=await browserForPng()
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true})
  for(const sample of samples){
    const raw=JSON.parse(await readFile(example(sample.path),'utf8'))
    const result=await generate(raw,undefined,browser)
    checkExports(raw,result,sample)
    const {data,scene}=result
    assert.equal(data.png.readUInt32BE(16),2*scene.width)
    assert.equal(data.png.readUInt32BE(20),2*scene.height)
    const tiled = await page.evaluate(async base64=>{
      const image=new Image()
      image.src='data:image/png;base64,'+base64
      await image.decode()
      const c=document.createElement('canvas')
      c.width=96
      c.height=80
      const g=c.getContext('2d')
      function sample(x,y) {
        g.drawImage(image,x,y,c.width,c.height,0,0,c.width,c.height)
        return c.toDataURL()
      }
      const logo=sample(48,54)
      return logo===sample(image.width/2+48,54) || logo===sample(48,image.height/2+54)
    },data.png.toString('base64'))
    assert.equal(tiled,false,'PNG contains repeated quadrants')
    assert.ok(await page.evaluate(xml=>{
      const parser=new DOMParser()
      return xml.every(s=>!parser.parseFromString(s,'application/xml').querySelector('parsererror'))
    },[data.drawio,data.svg]))
    await page.goto('about:blank')
    await page.setContent(data.html)
    const img=page.locator('img')
    await img.waitFor({state:'visible',timeout:5000})
    assert.equal(await img.getAttribute('alt'),raw.title)
    assert.equal(await page.getAttribute('#save','aria-label'),sample.locale==='en'?'Save SVG':'保存 SVG')
    assert.equal(await page.getAttribute('#save','href'),await img.getAttribute('src'))
    const initial=await img.boundingBox()
    await page.click('#plus')
    const zoomed=await img.boundingBox()
    assert.ok(zoomed.width>initial.width)
    await page.keyboard.press('ArrowRight')
    assert.ok((await img.boundingBox()).x<zoomed.x)
    await page.click('#fit')
    assert.deepEqual(await img.boundingBox(),initial)
  }
})
