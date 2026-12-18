import { icons } from 'lucide'
import { readFileSync } from 'node:fs'

export const notice = readFileSync(new URL('../ICON-LICENSE.txt', import.meta.url), 'utf8')
export const xml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;')

const key = name => name.toLowerCase().replaceAll('-', '')
const shapes = new Map(Object.entries(icons).map(([name, value]) => [key(name), value]))
export const knownIcon = name => shapes.has(key(name))

const rules = [
  [/redis|cache|缓存/i, 'layers'], [/数据库|mysql|sql|mongo|database|存储|数据层/i,'database'],
  [/网关|gateway|入口/i,'waypoints'], [/负载均衡|balancer/i,'split'],
  [/消息|kafka|rabbit|queue|event/i,'messages-square'], [/云|cloud/i,'cloud'],
  [/用户|会员|人员|客户|团队|user|client/i,'users'], [/手机|移动|mobile/i,'smartphone'],
  [/前端|web|浏览器|工作台/i,'monitor'], [/网络|dns|cdn|network/i,'network'],
  [/认证|身份|权限|auth|login/i,'key-round'], [/日志|log|文档/i,'scroll-text'],
  [/监控|告警|metrics|monitor/i,'activity'], [/security|安全|风控|防火墙/i,'shield-check'],
  [/指标|统计|分析|analytics|报表/i,'chart-column'], [/模型|智能|llm|agent/i,'brain-circuit'],
  [/订单|order/i,'receipt-text'], [/库存|仓储|inventory/i,'warehouse'], [/支付|pay/i,'credit-card'],
  [/api|接口|开发/i,'code-xml'], [/算力|gpu|cpu|计算/i,'cpu'], [/容器|container|docker/i,'container'],
  [/资源|主机|设施|server/i,'server'], [/业务|流程|workflow/i,'workflow'],
  [/应用|门户|产品|服务|service/i,'layout-grid']
]
export const inferIcon = text => rules.find(([pattern]) => pattern.test(text))?.[1] ?? 'box'

export function iconSvg(name, color, size) {
  const paths = shapes.get(key(name)) ?? shapes.get('box')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+
    '" viewBox="0 0 24 24" fill="none" stroke="'+xml(color)+
    '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+
    paths.map(([tag, attrs]) => '<'+tag+' '+Object.entries(attrs).map(([k,v]) =>
      k+'="'+xml(v)+'"').join(' ')+'/>').join('')+'</svg>'
}
