import { inferIcon, knownIcon } from './icons.mjs'

export const templates = ['layered','topology','enterprise','business','cloud']

export function choose(s) {
  if (s.template && s.template !== 'auto') return s.template
  if (s.groups || s.links) return 'topology'
  if (s.layers?.some?.(l=>l?.process)) return 'business'
  const name = [s.title,s.subtitle,...(Array.isArray(s.layers)?s.layers:[]).map(l=>l?.name)].join(' ')
  if (/云平台|云服务层|资源池|cloud|paas|iaas/i.test(name)) return 'cloud'
  if (/业务架构|业务平台|business|lifecycle|全周期/i.test(name)) return 'business'
  if (/企业|技术架构|数据中台|enterprise|capability|data platform/i.test(name)) return 'enterprise'
  return 'layered'
}

function check(ok, message) { if (!ok) throw Error(message) }
function string(v, path, len=100) {
  check(typeof v==='string' && v.trim() && v.length<=len && !/[\u0000-\u001f\ufffe\uffff\p{Cs}]/u.test(v),
    path+' must be a non-empty single line of at most '+len+' characters')
  return v.trim()
}
function list(v,path,limit,min=1) {
  check(Array.isArray(v) && v.length>=min && v.length<=limit, path+' must contain '+min+'–'+limit+' entries')
  return v
}
function object(v,path,keys) {
  check(v && typeof v==='object' && !Array.isArray(v),path+' must be an object')
  for (const k of Object.keys(v)) check(keys.includes(k),'Unexpected field '+path+'.'+k)
}
function icon(value, label) {
  if (value === undefined) return inferIcon(label)
  check(typeof value === 'string' && /^[a-zA-Z0-9-]+$/.test(value) && knownIcon(value),
    'Unknown Lucide icon for '+label+': '+value)
  return value
}

export function normalize(input) {
  object(input,'diagram',['title','subtitle','template','layers','groups','links','left','right','flow','flowLabel'])
  const title = string(input.title,'title')
  const subtitle = input.subtitle===undefined ? undefined : string(input.subtitle,'subtitle',160)
  if(input.template !== undefined) check([...templates,'auto'].includes(input.template),'Invalid template')
  const template = choose(input)
  const s={title,subtitle,template}
  const ids=new Set()
  function items(raw,path,limit=24,needId=false) {
    return list(raw,path,limit).map((v,i)=>{
      const p=path+'['+i+']'
      const n=typeof v==='string'?{name:v}:v
      object(n,p,['id','name','icon','note'])
      const name=string(n.name,p+'.name')
      const id=n.id===undefined&&!needId ? undefined : string(n.id,p+'.id',64)
      if (id) {
        check(/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)&&!id.startsWith('auto-'),'Invalid node id: '+id)
        check(!ids.has(id),'Duplicate node id: '+id)
        ids.add(id)
      }
      const note=n.note===undefined?undefined:string(n.note,p+'.note',160)
      return {id,name,icon:icon(n.icon,name),note}
    })
  }
  function side(g) {
    object(g,'sidebar',['name','items'])
    return {name:string(g.name,'sidebar.name',48),items:items(g.items,'sidebar.items',12)}
  }
  if (template==='topology') {
    check(!('layers' in input || 'left' in input || 'right' in input),'Topology takes groups and links, without layers or sidebars')
    s.groups=list(input.groups,'groups',18).map((g,i)=>{
      object(g,'group',['name','items','column'])
      if (g.column!==undefined) check(Number.isInteger(g.column) && g.column>=0 && g.column<6,'Invalid column')
      return {name:string(g.name,'groups.name',48),column:g.column,items:items(g.items,'groups['+i+'].items',16,true)}
    })
    s.links=list(input.links??[],'links',160,0).map(l=>{
      object(l,'link',['from','to','label','dashed'])
      check(ids.has(l.from) && ids.has(l.to),'Unknown endpoint: '+l.from+' → '+l.to)
      check(l.from!==l.to,'Self-links are unsupported: '+l.from)
      if(l.dashed!==undefined) check(typeof l.dashed==='boolean','dashed must be boolean')
      return {...l,label:l.label===undefined?undefined:string(l.label,'link.label',80)}
    })
  } else {
    check(!('groups' in input || 'links' in input),'Use topology for top-level groups and links')
    s.layers=list(input.layers,'layers',12).map((l,i)=>{
      object(l,'layer',['name','icon','groups','bar','process','arrow'])
      const name=string(l.name,'layer.name',48)
      if(l.process!==undefined) check(typeof l.process==='boolean','process must be boolean')
      if(l.arrow!==undefined) check(['up','down'].includes(l.arrow)&&i<input.layers.length-1,'arrow requires another layer below and a direction of up or down')
      const groups=list(l.groups,'layer.groups',6).map(g=>{
        object(g,'group',['name','items','columns'])
        if (g.columns!==undefined) check(Number.isInteger(g.columns)&&g.columns>=1&&g.columns<=10,'Invalid columns')
        return {name:g.name===undefined?undefined:string(g.name,'group.name',64),
          columns:g.columns,items:items(g.items,'layer.items')}
      })
      return {name,icon:icon(l.icon,name),groups,process:l.process,arrow:l.arrow,
        bar:l.bar===undefined?undefined:string(l.bar,'layer.bar',200)}
    })
    if (input.left) s.left=side(input.left)
    if (input.right) s.right=list(input.right,'right',4).map(side)
  }
  if (input.flow) s.flow=items(input.flow,'flow',10)
  if (input.flowLabel!==undefined) {
    check(s.flow,'flowLabel needs flow')
    s.flowLabel=string(input.flowLabel,'flowLabel',36)
  }
  return s
}
