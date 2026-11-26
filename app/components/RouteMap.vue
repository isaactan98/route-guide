<script setup lang="ts">
/* 路线地图：Leaflet 只在浏览器里载入；路线由 OSRM 按 anchors 规划，按坐标缓存 7 天。 */
import type { Route, RouteInfo } from '~/utils/guides'

/* CARTO 暗色底图从 2026 年 8 月底起需要免费 API key：
   到 https://carto.com/basemaps/apikey 申请（要填你部署的网域），拿到后填在下面。
   留空则改用 OpenStreetMap 标准底图 + 暗色滤镜（不需 key）。 */
const CARTO_KEY = ''

const props = defineProps<{ routes: Route[] }>()
const emit = defineEmits<{ info: [id: string, data: RouteInfo | null] }>()

const canvas = ref<HTMLElement>()
const status = ref('正在规划路线…')
const results = reactive<Record<string, RouteInfo | null | 'pending'>>(Object.fromEntries(props.routes.map(r => [r.id, 'pending'])))
const active = ref<string | null>(null)
const coarse = ref(false)
const dragOn = ref(false)
const gpxInfo = ref('')
const hasGpx = ref(false)
const gpxInput = ref<HTMLInputElement>()

let L: typeof import('leaflet') | null = null
let map: import('leaflet').Map | null = null
let gpxLayer: import('leaflet').Polyline | null = null
const layers: Record<string, { line: import('leaflet').Polyline; markers: import('leaflet').CircleMarker[]; bounds: import('leaflet').LatLngBounds }> = {}

const legendText = (id: string) => {
  const d = results[id]
  if (d === 'pending' || d === undefined) return '计算中…'
  return d ? `${d.km.toFixed(0)} km · ${fmtDuration(d.min)}` : '直线示意'
}

async function fetchRoute(r: Route): Promise<RouteInfo> {
  const coords = r.anchors.map(a => `${a.lng},${a.lat}`).join(';')
  const key = 'osrm:v3:' + coords // 改了路线坐标就会自动重新规划
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null')
    if (cached && Date.now() - cached.t < 7 * 864e5) return cached.d
  } catch {}
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12000)
  const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`, { signal: ctrl.signal })
  clearTimeout(timer)
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const json = await res.json()
  if (json.code !== 'Ok' || !json.routes?.length) throw new Error(json.code || 'no route')
  const rt = json.routes[0]
  const d: RouteInfo = { coords: rt.geometry.coordinates.map(([lng, lat]: number[]) => [lat, lng]), km: rt.distance / 1000, min: rt.duration / 60 }
  try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })) } catch {}
  return d
}

const esc = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

function drawRoute(r: Route, data: RouteInfo | null) {
  if (!L || !map) return
  const latlngs = data ? data.coords : r.anchors.map(a => [a.lat, a.lng] as [number, number])
  const line = L.polyline(latlngs, { color: r.color, weight: 5, opacity: 0.9, lineJoin: 'round', dashArray: data ? undefined : '8 10' }).addTo(map)
  line.bindTooltip(esc(`${r.id} ${r.badge || ''}`), { sticky: true, className: 'wp-tip' })
  line.on('click', () => focus(r.id))
  const markers = r.anchors.map((a, i) => L!.circleMarker([a.lat, a.lng], {
    radius: i === 0 ? 8 : 5.5, color: '#090D16', weight: 2, fillColor: i === 0 ? r.color : '#E2E8F0', fillOpacity: 1
  }).addTo(map!).bindTooltip(esc(a.name), { direction: 'top', offset: [0, -6], className: 'wp-tip' }))
  layers[r.id] = { line, markers, bounds: line.getBounds() }
}

function focus(id: string) {
  if (!map || !layers[id]) return
  for (const [k, l] of Object.entries(layers)) {
    const on = k === id
    l.line.setStyle({ opacity: on ? 1 : 0.2, weight: on ? 6 : 4 })
    l.markers.forEach(m => m.setStyle({ opacity: on ? 1 : 0.3, fillOpacity: on ? 1 : 0.3 }))
    if (on) l.line.bringToFront()
  }
  map.fitBounds(layers[id].bounds, { padding: [32, 32] })
  active.value = id
}

function showAll() {
  if (!map || !L) return
  let b: import('leaflet').LatLngBounds | null = null
  for (const l of Object.values(layers)) {
    l.line.setStyle({ opacity: 0.9, weight: 5 })
    l.markers.forEach(m => m.setStyle({ opacity: 1, fillOpacity: 1 }))
    b = b ? b.extend(l.bounds) : L.latLngBounds(l.bounds.getSouthWest(), l.bounds.getNorthEast())
  }
  if (gpxLayer) b = b ? b.extend(gpxLayer.getBounds()) : gpxLayer.getBounds()
  if (b) map.fitBounds(b, { padding: [28, 28] })
  active.value = null
}

function toggleDrag() {
  if (!map) return
  dragOn.value = !map.dragging.enabled()
  dragOn.value ? map.dragging.enable() : map.dragging.disable()
}

/* ---- GPX ---- */
function haversine(a: number[], b: number[]) {
  const R = 6371, rad = (x: number) => x * Math.PI / 180
  const dLat = rad(b[0]! - a[0]!), dLng = rad(b[1]! - a[1]!)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0]!)) * Math.cos(rad(b[0]!)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
function onGpx(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !map || !L) return
  const reader = new FileReader()
  reader.onload = () => {
    const doc = new DOMParser().parseFromString(String(reader.result), 'application/xml')
    const pts = [...doc.querySelectorAll('trkpt, rtept')]
      .map(p => [parseFloat(p.getAttribute('lat') || ''), parseFloat(p.getAttribute('lon') || '')] as [number, number])
      .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b))
    if (pts.length < 2) { gpxInfo.value = '这个文件里没有可用的轨迹点，确认导出的是 GPX 轨迹（track）。'; return }
    if (gpxLayer) map!.removeLayer(gpxLayer)
    gpxLayer = L!.polyline(pts, { color: '#E2E8F0', weight: 4, opacity: 0.95, dashArray: '2 6', lineCap: 'round' }).addTo(map!)
    let km = 0
    for (let i = 1; i < pts.length; i++) km += haversine(pts[i - 1]!, pts[i]!)
    map!.fitBounds(gpxLayer.getBounds(), { padding: [28, 28] })
    gpxInfo.value = `已叠加 ${file.name}：${pts.length} 个点，约 ${km.toFixed(1)} km（白色虚线）`
    hasGpx.value = true
  }
  reader.onerror = () => { gpxInfo.value = '读取文件失败，换一个文件再试。' }
  reader.readAsText(file)
}
function clearGpx() {
  if (gpxLayer && map) { map.removeLayer(gpxLayer); gpxLayer = null }
  gpxInfo.value = ''
  hasGpx.value = false
  if (gpxInput.value) gpxInput.value.value = ''
}

const onResize = () => map?.invalidateSize()

onMounted(async () => {
  try { L = await import('leaflet') } catch {
    status.value = '地图组件加载失败，请检查网络后刷新。'
    props.routes.forEach(r => { results[r.id] = null; emit('info', r.id, null) })
    return
  }
  const first = props.routes[0]?.anchors[0] || { lat: 1.55, lng: 103.6 }
  coarse.value = matchMedia('(pointer: coarse)').matches
  map = L.map(canvas.value!, { scrollWheelZoom: false }).setView([first.lat, first.lng], 10)
  L.control.scale({ metric: true, imperial: false, position: 'bottomright' }).addTo(map)
  const ATTR_OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  if (CARTO_KEY) {
    L.tileLayer(`https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${encodeURIComponent(CARTO_KEY)}`, {
      maxZoom: 19, subdomains: 'abcd', attribution: ATTR_OSM + ' &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(map)
  } else {
    canvas.value!.classList.add('osm-dark')
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin', attribution: ATTR_OSM
    } as any).addTo(map)
  }
  // 手机：单指先滚动页面，按“解锁拖动”才拖地图
  if (coarse.value) map.dragging.disable()

  let failed = 0
  const data = await Promise.all(props.routes.map(r => fetchRoute(r).catch(() => { failed++; return null })))
  props.routes.forEach((r, i) => {
    results[r.id] = data[i]!
    emit('info', r.id, data[i]!)
    drawRoute(r, data[i]!)
  })
  showAll()
  status.value = failed ? `${failed} 条路线规划失败，虚线为地标直线示意` : ''
  setTimeout(onResize, 300)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => { window.removeEventListener('resize', onResize); map?.remove(); map = null })

defineExpose({ focus })
</script>

<template>
  <div class="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
    <div class="relative min-w-0 overflow-hidden rounded-2xl border border-rim">
      <div ref="canvas" class="h-[56vh] min-h-[320px] max-h-[560px] w-full bg-panel" />
      <button v-if="coarse" type="button" class="absolute right-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-lg border border-rim bg-panel/95 px-3 py-2 text-sm font-bold text-ink" @click="toggleDrag">
        <LucideIcon name="hand" class="h-4 w-4 text-ember" /><span>{{ dragOn ? '锁定地图' : '解锁拖动' }}</span>
      </button>
      <p v-if="status" class="absolute left-3 bottom-8 z-[500] max-w-[calc(100%-1.5rem)] rounded-md bg-pit/90 px-3 py-1.5 text-xs text-dim">{{ status }}</p>
    </div>

    <aside class="min-w-0 flex flex-col gap-3">
      <div class="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
        <button v-for="r in routes" :key="r.id" type="button" :aria-pressed="active === r.id"
          class="flex min-w-0 items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors hover:border-ember/50"
          :class="active === r.id ? 'border-ember bg-ember/10' : 'border-rim bg-panel'" @click="focus(r.id)">
          <span class="h-1.5 w-7 shrink-0 rounded-full" :style="{ background: r.color }" />
          <span class="min-w-0">
            <span class="block truncate text-sm font-bold">{{ r.id }} {{ r.badge }}</span>
            <span class="block truncate text-xs text-dim">{{ legendText(r.id) }}</span>
          </span>
        </button>
      </div>
      <button type="button" class="inline-flex items-center justify-center gap-2 rounded-lg border border-rim bg-panel px-4 py-2.5 text-sm font-bold text-ink hover:border-ember/60 transition-colors" @click="showAll">
        <LucideIcon name="scan" class="h-4 w-4" />显示全部路线
      </button>
      <div class="rounded-lg border border-dashed border-rim p-4">
        <p class="text-sm font-bold">叠加你的 GPX 轨迹</p>
        <p class="mt-1 text-xs text-dim leading-relaxed">用 Strava、Google Maps 时间线导出或任何录轨 App 导出 .gpx，文件只在你的浏览器里读取，不会上传。</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <label class="inline-flex cursor-pointer items-center gap-2 rounded-md bg-ember px-3 py-2 text-sm font-bold text-pit hover:bg-[#ff6a33]">
            <LucideIcon name="upload" class="h-4 w-4" />选择 GPX
            <input ref="gpxInput" type="file" accept=".gpx,application/gpx+xml" class="sr-only" @change="onGpx">
          </label>
          <button v-if="hasGpx" type="button" class="rounded-md border border-rim px-3 py-2 text-sm text-dim hover:text-ink" @click="clearGpx">清除轨迹</button>
        </div>
        <p class="mt-2 text-xs text-ink/80">{{ gpxInfo }}</p>
      </div>
    </aside>
  </div>
</template>
