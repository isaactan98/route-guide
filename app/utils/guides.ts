/* 读取 guides/*.yml。build 时把所有指南打包进网站；
   文件名就是网址（skudai.yml → /skudai），以 _ 开头的文件不是指南。
   格式有错时 build 会直接失败并指出哪个文件哪里错，不会把坏掉的页面发布出去。 */

export interface Anchor { name: string; lat: number; lng: number }
export interface Route {
  id: string
  type: 'solo' | 'convoy' | string
  color: string
  name: string
  badge?: string
  category?: string
  tags?: string[]
  recommend?: number
  difficulty?: number
  path?: string[]
  anchors: Anchor[]
  features?: string[]
  time?: string
  timeIcon?: string
  tips?: string[]
  gauges?: { curve?: number; surface?: number; light?: number }
}
export interface SafetyItem {
  tone?: 'redline' | 'caution' | 'ember'
  icon?: string
  title: string
  body: string
  note?: string
  source?: { label?: string; url: string }
}
export interface ChecklistItem { icon?: string; text: string }
export interface Guide {
  id: string
  order?: number
  title: string[]
  subtitle?: string
  start?: string
  description?: string
  intro?: string
  heroCaption?: string
  club?: string
  updated?: string
  cover?: string
  routes: Route[]
  safety: SafetyItem[]
  checklist: ChecklistItem[]
}

// YAML 由 nuxt.config.ts 里的 guides-yaml 插件在 build 时解析
const files = import.meta.glob('~~/guides/*.yml', { import: 'default', eager: true }) as Record<string, any>

function check(file: string, g: any): Guide {
  const fail = (msg: string) => { throw new Error(`[指南格式错误] guides/${file}.yml：${msg}`) }
  if (!/^[a-z0-9_-]+$/.test(file)) fail('文件名只能用英文小写、数字、- 或 _')
  if (!g.title) fail('缺少 title')
  if (!Array.isArray(g.routes) || !g.routes.length) fail('routes 至少要有一条路线')
  const seen = new Set<string>()
  g.routes.forEach((r: any, i: number) => {
    const where = `第 ${i + 1} 条路线${r?.id ? `（${r.id}）` : ''}`
    if (!r?.id) fail(`${where} 缺少 id`)
    if (seen.has(String(r.id))) fail(`路线 id「${r.id}」重复了`)
    seen.add(String(r.id))
    if (!r.name) fail(`${where} 缺少 name`)
    if (!Array.isArray(r.anchors) || r.anchors.length < 2) fail(`${where} 的 anchors 至少要两个坐标点`)
    r.anchors.forEach((a: any, j: number) => {
      if (typeof a?.lat !== 'number' || typeof a?.lng !== 'number') fail(`${where} 的第 ${j + 1} 个坐标点 lat / lng 要是数字`)
    })
    r.color ||= '#FF4500'
    r.type ||= 'solo'
  })
  return {
    ...g,
    id: file,
    title: [].concat(g.title),
    safety: g.safety ?? common.safety ?? [],
    checklist: g.checklist ?? common.checklist ?? []
  }
}

const name = (path: string) => path.split('/').pop()!.replace(/\.yml$/, '')
const commonPath = Object.keys(files).find(p => name(p) === '_common')
const common: { safety?: SafetyItem[]; checklist?: ChecklistItem[] } = commonPath ? files[commonPath] : {}

export const guides: Guide[] = Object.entries(files)
  .filter(([p]) => !name(p).startsWith('_'))
  .map(([p, data]) => check(name(p), data ?? {}))
  .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.id.localeCompare(b.id))

export const findGuide = (id: string) => guides.find(g => g.id === id)

/** OSRM 规划结果：coords 为 [lat, lng] 线段，km 里程，min 分钟 */
export interface RouteInfo { coords: [number, number][]; km: number; min: number }

export function fmtDuration(min: number) {
  const h = Math.floor(min / 60), m = Math.round(min % 60)
  return h ? `${h} 小时 ${m} 分` : `${m} 分钟`
}
