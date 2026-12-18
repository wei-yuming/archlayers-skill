import { footer } from './scene.mjs'

// Solid rail, section title, pale surface, border.
const colors = [
  ['#256DDA','#154B9F','#F0F6FF','#BDD4F7'],
  ['#078894','#00656F','#EFFBFC','#A9DFE4'],
  ['#258353','#166542','#F0FAF5','#B9E2CE'],
  ['#7553BB','#573799','#F7F4FF','#D8CBF4'],
  ['#C86417','#994511','#FFF7EE','#F2D2AF']
]
const white='#FFFFFF'
const sum = xs => xs.reduce((a,b)=>a+b,0)
const max = xs => Math.max(0,...xs)
const cell = (s, n, w, padding=0) => ({...n,w,h:s.needed(n,w)+padding})

function planGroup(s,g,t,idx,rowIndex,width,layer) {
  const cloud=t==='cloud', dense=t==='enterprise', biz=t==='business'
  const process=layer.process
  const palette = t==='layered'?rowIndex : cloud && rowIndex===1?[0,2,3][idx] :
    biz?[4,0,3,2][rowIndex%4]:0
  const [accent,ink,pale,line]=colors[(palette??0)%colors.length]
  const inner=width-20
  const maxColumns=Math.max(1,Math.floor((inner+8)/(dense?94:101)))
  const cols=Math.min(g.items.length,g.columns??maxColumns,maxColumns)
  const cw=(inner+8)/cols-8
  const strip = !g.name && !dense && !biz && cw>=150
  const withIcon = !dense && (!biz||rowIndex===0) && !process
  const heading=g.name?cell(s,{
    text:g.name,bold:true,size:dense?19:21,color:process?white:ink,fill:process?accent:'none',
    radius:process?8:0
  },process?width:inner,process?18:10):null
  const headH=heading?.h??0
  const rows=[]
  for(let i=0;i<g.items.length;i+=cols){
    const slice=g.items.slice(i,i+cols)
    const w=(inner+8)/slice.length-8
    const items=slice.map(item=>{
      const hasTile = cloud||dense||!g.name||biz&&!withIcon
      const props={
        id:item.id,text:item.name,note:item.note,icon:withIcon?item.icon:undefined,
        iconSize:strip?31:cloud?34:35,iconColor:accent,
        size:dense?17:18,bold:!dense&&!process,direction:strip?'horizontal':'vertical',
        fill:hasTile?dense?'#E4EDFF':white:'none',color:dense?'#173F89':'#19304C',
        stroke:hasTile&&!dense&&!process?line:'none',radius:dense?4:8
      }
      return cell(s,props,w,withIcon?24:dense?16:20)
    })
    const h=max(items.map(n=>n.h))
    rows.push({items,h})
  }
  const minHeight=headH+sum(rows.map(r=>r.h))+8*(rows.length-1)+(heading&&!process?14:20)
  const back={w:width,stroke:line,fill:dense?white:pale,radius:dense?6:12,dashed:dense}
  return {minHeight,paint(x,y,h) {
    s.box({...back,x,y,h})
    if(heading) s.node({...heading,x:x+(process?0:10),y:y+(process?0:4)})
    let top=y+headH+(heading&&!process?4:10)
    for (const row of rows) {
      const height=row.h+(h-minHeight)/rows.length
      row.items.forEach((n,j)=>s.node({...n,x:x+10+j*(n.w+8),y:top,h:height}))
      top+=height+8
    }
  }}
}

function planLayer(s,layer,i,x,w,template) {
  const biz=template==='business', dense=template==='enterprise', cloud=template==='cloud'
  const [accent,ink,pale,line]=colors[template==='layered'?i%colors.length:biz?[4,0,3,2][i%4]:0]
  const railW = biz?166:cloud?129:157
  const rail=cell(s,{text:layer.name,icon:layer.icon,size:cloud?21:23,iconSize:38,bold:true,
    direction:'vertical',fill:cloud?'none':biz?pale:dense?'#275BC2':accent,
    color:cloud||biz?ink:white,iconColor:cloud||biz?accent:white,radius:dense?6:11
  },railW,24)
  const start=x+railW+12
  const area=w-railW-24
  const gap=layer.process?44:12
  const free=area-(layer.groups.length-1)*gap
  const weights=layer.groups.map(g=>cloud?Math.min(g.columns??g.items.length,3):1)
  const base = Math.min(138,free/weights.length)
  const share = (free-base*weights.length)/sum(weights)
  const widths=weights.map(k=>base+share*k)
  const groups=layer.groups.map((g,j)=>planGroup(s,g,template,j,i,widths[j],layer))
  const bar=layer.bar ? cell(s,{text:layer.bar,fill:pale,stroke:line,color:ink,bold:true,size:18,radius:7},area,14) : null
  const bh=bar?bar.h+9:0
  const minHeight=Math.max(rail.h,max(groups.map(g=>g.minHeight))+bh+22)
  return {minHeight,gap:layer.arrow?38:dense?10:14,paint(y,h) {
    s.box({x,y,w,h,radius:dense?7:12,stroke:line,fill:cloud?'#F6F9FF':white,sw:1.4})
    s.node({...rail,x,y,h})
    const groupH=h-bh-22
    let gx=start
    groups.forEach((g,j)=>{
      if(layer.process&&j){
        const mid=y+11+groupH/2
        s.edge({points:[[gx-gap+7,mid],[gx-7,mid]],sw:4,color:accent})
      }
      g.paint(gx,y+11,groupH)
      gx+=widths[j]+gap
    })
    if(bar) s.node({...bar,x:start,y:y+h-11-bar.h})
    if(layer.arrow) {
      const middle=x+w/2, top=y+h+4
      const points=[[middle,top],[middle,top+29]]
      s.edge({points:layer.arrow==='up'?points.reverse():points,sw:4,color:colors[0][0]})
    }
  }}
}

function planSide(s,block,x,w,i,vertical) {
  const [accent,ink,pale,line]=colors[(i*2)%colors.length]
  const heading=cell(s,{text:block.name,size:23,color:ink,bold:true},w-16,29)
  const items=block.items.map(item=>cell(s,{
    id:item.id,text:item.name,note:item.note,icon:item.icon,iconColor:accent,iconSize:vertical?42:34,
    align:vertical?'center':'left',direction:vertical?'vertical':'horizontal',size:19,bold:true,noteSize:16,
    fill:white,stroke:line,radius:10
  },w-24,26))
  const minHeight = heading.h+sum(items.map(n=>n.h+12))
  return {minHeight,paint(y,h) {
    s.box({x,y,w,h,stroke:line,radius:13,fill:pale,sw:1.5})
    s.node({...heading,x:x+8,y})
    let base=y+heading.h
    for(const item of items){
      const ih=item.h+(h-minHeight)/items.length
      s.node({...item,x:x+12,y:base,h:ih})
      base+=ih+12
    }
  }}
}

export function layers(s,spec) {
  const left=spec.left?planSide(s,spec.left,24,176,0,true):null
  const right=(spec.right??[]).map((block,i)=>planSide(s,block,s.width-294,270,i,false))
  const x=left?216:24
  const span=s.width-x-(right.length?310:24)
  const plans=spec.layers.map((l,i)=>planLayer(s,l,i,x,span,spec.template))
  const layersH=sum(plans.map(p=>p.minHeight+p.gap))-plans.at(-1).gap
  const rightH=sum(right.map(p=>p.minHeight+14))-14
  const height=Math.max(layersH,rightH,left?.minHeight??0)
  left?.paint(s.top,height)
  function paintRows(rows,min,defaultGap){
    let y=s.top
    for(const row of rows) {
      const h=row.minHeight+(height-min)/rows.length
      row.paint(y,h)
      y+=h+(row.gap??defaultGap)
    }
  }
  paintRows(right,rightH,14)
  paintRows(plans,layersH)
  s.height=footer(s,spec.flow,s.top+height,spec.flowLabel)
}
