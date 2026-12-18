import { xml, iconSvg, notice } from './icons.mjs'

export const font = 'Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "WenQuanYi Zen Hei", sans-serif'
const num = v => Math.round(v*100)/100
const lineHeight = size => Math.ceil(size*1.24)

// A run with Chromium supplies measured glyph widths. The conservative fallback
// also lets the layout engine run in Node alone for vector-only exports.
function measureChars(s, widths, size, bold) {
  let length = 0
  for (const ch of s) {
    length += widths?.[Number(bold)]?.[ch] ??
      (/[il .,|]/.test(ch) ? .34 : /[MW@]/.test(ch) ? .98 : ch.codePointAt(0) < 128 ? .66 : 1)
  }
  return length * size
}

export class Scene {
  constructor(spec, widths) {
    this.width = 1640
    this.shapes = []
    this.title = spec.title
    this.widths = widths
    const head = {text: spec.title, size: 34, color:'#102749', bold:true, align:'left'}
    const info = {text: spec.subtitle, size:19, color:'#4B6380'}
    const right = spec.subtitle ? Math.min(600, this.measure(spec.subtitle,19) + 24) : 0
    this.top = Math.max(94, this.needed(head,1546-right)+32, right && this.needed(info,right)+32)
    this.node({x:26,y:this.top/2-22,w:44,h:44,icon:'layers',iconSize:30,iconColor:'#FFFFFF',fill:'#245FCE',radius:11})
    this.node({...head, x:78, y:0, w:1546-right, h:this.top})
    if (right) this.node({...info,x:1616-right,y:0,w:right,h:this.top})
  }
  measure(text,size=18,bold=false) {
    return measureChars(text, this.widths, size, bold)
  }
  wrap(text,width,size=18,bold=false) {
    if (!text) return []
    const lines = []
    for (const paragraph of text.split('\n')) {
      let line = ''
      const fits = s => this.measure(s,size,bold) <= width
      for (let token of paragraph.match(/[a-zA-Z0-9._\-]+|./gu) ?? []) {
        if (line && !fits(line+token)) {
          lines.push(line.trimEnd())
          line = ''
          token = token.trimStart()
        }
        for (const c of token) {
          if (line && !fits(line+c)) {
            lines.push(line)
            line = ''
          }
          line += c
        }
      }
      lines.push(line.trimEnd())
    }
    return lines
  }
  content(props,w) {
    const n = {size:18, noteSize:15, iconSize:32, direction:'horizontal', ...props}
    const vertical = n.direction === 'vertical'
    const gap = n.icon && (n.text || n.note) ? 8 : 0
    const iw = n.icon ? n.iconSize : 0
    const available = w - (vertical ? 0 : iw+gap) - (n.align==='left'?16:10)
    const lines = this.wrap(n.text,available,n.size,n.bold)
    const notes = this.wrap(n.note,available,n.noteSize)
    const tw = (arr,sz,b) => Math.max(0,...arr.map(s=>this.measure(s,sz,b)))
    const textH = lines.length*lineHeight(n.size)+notes.length*lineHeight(n.noteSize)+(notes.length ? 3 : 0)
    const totalH = vertical ? textH + gap + iw : Math.max(iw,textH)
    return {text:lines.join('\n'),note:notes.join('\n'),textWidth:tw(lines,n.size,n.bold),
      noteWidth:tw(notes,n.noteSize,false), textH,totalH,iw,gap}
  }
  needed(props,w) { return this.content(props,w).totalH }
  node(props) {
    const n = {kind:'node', fill:'none',stroke:'none',sw:1,radius:0,align:'center',color:'#192D48',
      iconColor:'#2762CA',direction:'horizontal',iconSize:32,size:18,noteSize:15,noteColor:'#536983',...props}
    n.id ??= 'auto-'+this.shapes.length
    Object.assign(n,this.content(n,n.w))
    if (n.totalH > n.h + 2) throw Error('Increase layout height for '+(n.text||n.id)+' ('+n.totalH+' > '+n.h+')')
    this.shapes.push(n)
    return n
  }
  box(props) { return this.node(props) }
  edge(props) {
    this.shapes.push({kind:'edge',arrow:true,sw:2.6,color:'#407CE0',...props})
  }
}

function renderNode(n) {
  const {x,y,w,h,iw,gap,totalH,textH} = n
  const vertical = n.direction === 'vertical'
  const labelW = Math.max(n.textWidth,n.noteWidth)
  const left = n.align === 'left' ? 8 : (w-labelW-(vertical?0:iw+gap))/2
  const center = n.align !== 'left'
  const labelX = center ? (w+(vertical?0:iw+gap))/2 : left+(vertical?0:iw+gap)
  let top = (h-textH+(vertical?iw+gap:0))/2
  let s = '<g data-id="'+xml(n.id)+'" transform="translate('+num(x)+' '+num(y)+')">'
  if (n.fill!=='none'||n.stroke!=='none') {
    s+='<rect width="'+num(w)+'" height="'+num(h)+'" rx="'+n.radius+'" fill="'+n.fill+
      '" stroke="'+n.stroke+'" stroke-width="'+n.sw+'"'+(n.dashed?' stroke-dasharray="6 5"':'')+'/>'
  }
  if (iw) {
    const ix = vertical ? (w-iw)/2 : left
    const iy = vertical ? (h-totalH)/2 : (h-iw)/2
    s+='<g transform="translate('+num(ix)+' '+num(iy)+')">'+iconSvg(n.icon,n.iconColor,iw)+'</g>'
  }
  function lines(text,size,color,bold) {
    if (!text) return
    for (const line of text.split('\n')) {
      s+='<text x="'+num(labelX)+'" y="'+num(top+lineHeight(size)/2+size*.35)+
        '" text-anchor="'+(center?'middle':'start')+'" font-weight="'+(bold?600:400)+
        '" fill="'+color+'" font-size="'+size+'">'+xml(line)+'</text>'
      top+=lineHeight(size)
    }
  }
  lines(n.text,n.size,n.color,n.bold)
  top+=3
  lines(n.note,n.noteSize,n.noteColor,false)
  return s+'</g>'
}

function renderEdge(e) {
  const pts = e.points.map(p=>p.map(num))
  const [x,y]=pts.at(-1), [px,py]=pts.at(-2)
  const angle = Math.atan2(y-py,x-px)*180/Math.PI
  const d = pts.map(p=>p.join(' ')).join(' L')
  const length = Math.min(Math.hypot(x-px,y-py),Math.max(9,e.sw*4))
  return '<path d="M'+d+'" stroke="'+e.color+'" stroke-width="'+e.sw+'" fill="none" stroke-linejoin="round"'+
    (e.dashed?' stroke-dasharray="7 5"':'')+'/>'+(e.arrow?
    '<path transform="translate('+x+' '+y+') rotate('+num(angle)+')" d="M1 0 L-'+length+' -'+length*.53+
    ' L-'+length+' '+length*.53+' Z" fill="'+e.color+'"/>':'')
}

export function svg(scene) {
  const {width,height,title,shapes}=scene
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+
    '" viewBox="0 0 '+width+' '+height+'" role="img" aria-labelledby="title" font-family="'+xml(font)+
    '"><title id="title">'+xml(title)+'</title><metadata>'+xml(notice)+'</metadata>\n'+
    '<rect width="100%" height="100%" fill="white"/>\n'+
    shapes.map(n=>n.kind==='edge'?renderEdge(n):renderNode(n)).join('\n')+'\n</svg>\n'
}

export function footer(scene,items,y,label) {
  if (!items?.length) return Math.ceil(y+24)
  const zh=/[\u4e00-\u9fff]/.test(scene.title)
  const step = (scene.width-202)/items.length
  const w = step-32
  const nodes=items.map(item=>({id:item.id,text:item.name,note:item.note,bold:true,size:17,
    icon:item.icon,iconSize:27,iconColor:'#336BCC',direction:step<173?'vertical':'horizontal'}))
  const h=Math.max(80,scene.needed({text:label,size:20,bold:true},134)+26,...nodes.map(n=>scene.needed(n,w)+32))
  const top=y+16, cy=top+h/2
  scene.box({x:24,y:top,w:scene.width-48,h,stroke:'#9CB7E7',radius:12,dashed:true,fill:'#F6F9FF'})
  scene.node({x:30,y:top,w:134,h,text:label??(zh?'数据流向':'Flow'),bold:true,size:20,color:'#194490'})
  scene.edge({points:[[164,cy-17],[164,cy+17]],arrow:false,color:'#BED1F2',sw:1.5})
  nodes.forEach((n,i)=>{
    const x=172+i*step+16
    scene.node({...n,x,y:top,w,h})
    if(i) scene.edge({points:[[x-31,cy],[x-4,cy]],color:'#7397D9'})
  })
  return Math.ceil(top+h+24)
}
