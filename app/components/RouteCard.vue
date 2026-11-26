<script setup lang="ts">
import type { Route, RouteInfo } from '~/utils/guides'

const props = defineProps<{ route: Route; info?: RouteInfo | null | 'pending' }>()
defineEmits<{ focus: [id: string] }>()

const TYPE_ICON: Record<string, string> = { solo: 'car', convoy: 'users' }
const GAUGE_META = { curve: '弯道密集度', surface: '路面平整度', light: '路灯照明' } as const

const r = computed(() => props.route)
const gauges = computed(() => (['curve', 'surface', 'light'] as const)
  .filter(k => typeof r.value.gauges?.[k] === 'number')
  .map(k => {
    const value = r.value.gauges![k]!
    const rad = 30, c = 2 * Math.PI * rad, arc = c * 0.75
    const low = (k === 'light' && value < 30) || (k === 'surface' && value < 45)
    return {
      key: k, label: GAUGE_META[k], value, rad, c, arc, fill: arc * value / 100,
      color: low ? '#EF4444' : '#FF4500',
      level: value >= 65 ? '高' : value >= 40 ? '中' : '低'
    }
  }))

const gmapsUrl = computed(() => {
  const a = r.value.anchors, f = (p: { lat: number; lng: number }) => `${p.lat},${p.lng}`
  const mid = a.slice(1, -1).map(f).join('|')
  return `https://www.google.com/maps/dir/?api=1&origin=${f(a[0]!)}&destination=${f(a[a.length - 1]!)}${mid ? '&waypoints=' + encodeURIComponent(mid) : ''}&travelmode=driving`
})

const distance = computed(() => {
  const i = props.info
  if (i === undefined || i === 'pending') return 'OSRM 估算里程计算中…'
  if (i === null) return '路线服务不可用，暂以直线示意'
  return `约 ${i.km.toFixed(0)} km · ${fmtDuration(i.min)}（OSRM 估算）`
})
</script>

<template>
  <article class="flex min-w-0 flex-col rounded-2xl border border-rim border-t-4 bg-panel p-5 sm:p-7" :style="{ borderTopColor: r.color }">
    <div class="flex items-start justify-between gap-4">
      <div class="min-w-0">
        <span class="font-display text-sm font-bold" :style="{ color: r.color }">{{ r.id }} {{ r.badge }}</span>
        <h3 class="mt-1 text-xl sm:text-2xl font-black leading-snug break-words">{{ r.name }}</h3>
        <p v-if="r.category" class="mt-1 text-sm text-dim">{{ r.category }}</p>
      </div>
      <LucideIcon :name="TYPE_ICON[r.type] || 'car'" class="h-7 w-7 shrink-0" :style="{ color: r.color }" />
    </div>

    <div v-if="r.tags?.length" class="mt-4 flex flex-wrap gap-2">
      <span v-for="t in r.tags" :key="t" class="rounded-md bg-rim px-2.5 py-1 text-xs font-medium text-ink/90">{{ t }}</span>
    </div>

    <dl class="mt-5 grid grid-cols-2 gap-3 text-sm">
      <div>
        <dt class="text-dim">推荐指数</dt>
        <dd class="mt-1">
          <span class="inline-flex gap-0.5" role="img" :aria-label="`推荐指数 ${r.recommend || 0} / 5`">
            <svg v-for="i in 5" :key="i" viewBox="0 0 24 24" class="h-4 w-4" :class="i <= (r.recommend || 0) ? 'fill-ember text-ember' : 'fill-transparent text-rim'" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" /></svg>
          </span>
        </dd>
      </div>
      <div>
        <dt class="text-dim">难度</dt>
        <dd class="mt-1.5">
          <span class="inline-flex gap-1" role="img" :aria-label="`难度 ${r.difficulty || 0} / 5`">
            <span v-for="i in 5" :key="i" class="h-2 w-4 rounded-sm" :class="i <= (r.difficulty || 0) ? (i >= 4 ? 'bg-redline' : 'bg-ember') : 'bg-rim'" />
          </span>
        </dd>
      </div>
    </dl>

    <div class="mt-6">
      <h4 class="flex items-center gap-2 text-sm font-bold text-dim"><LucideIcon name="navigation" class="h-4 w-4" />路线路径</h4>
      <ol class="mt-3">
        <li v-for="(p, i) in r.path || []" :key="i" class="relative pl-8" :class="{ 'pb-3': i < (r.path?.length || 0) - 1 }">
          <span v-if="i < (r.path?.length || 0) - 1" class="absolute left-[11px] top-6 bottom-0 w-0.5 bg-rim" />
          <span class="absolute left-0 top-0 grid h-6 w-6 place-items-center rounded-full font-display text-xs font-bold"
            :style="i === 0 ? { background: r.color, color: '#090D16' } : { border: `1.5px solid ${r.color}`, color: r.color }">{{ i + 1 }}</span>
          <span class="block text-sm leading-6 break-words">{{ p }}</span>
        </li>
      </ol>
      <p class="mt-3 flex items-start gap-2 text-sm text-ink/80">
        <LucideIcon name="timer" class="mt-0.5 h-4 w-4 shrink-0" :style="{ color: r.color }" /><span>{{ distance }}</span>
      </p>
      <div class="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
        <button type="button" class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rim px-3 py-2 text-sm font-bold hover:border-ember/60 transition-colors" @click="$emit('focus', r.id)">
          <LucideIcon name="map" class="h-4 w-4" />地图上看
        </button>
        <a :href="gmapsUrl" target="_blank" rel="noopener" class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rim px-3 py-2 text-sm font-bold whitespace-nowrap hover:border-ember/60 transition-colors">
          <LucideIcon name="navigation-2" class="h-4 w-4" />Google Maps
        </a>
      </div>
    </div>

    <div v-if="gauges.length" class="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
      <div v-for="g in gauges" :key="g.key" class="flex min-w-0 flex-col items-center rounded-lg border border-rim bg-pit px-1 py-3">
        <svg viewBox="0 0 80 80" class="block h-auto w-full max-w-[72px]" aria-hidden="true">
          <circle cx="40" cy="40" :r="g.rad" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round" :stroke-dasharray="`${g.arc} ${g.c}`" transform="rotate(135 40 40)" />
          <circle cx="40" cy="40" :r="g.rad" fill="none" :stroke="g.color" stroke-width="7" stroke-linecap="round" :stroke-dasharray="`${g.fill} ${g.c}`" transform="rotate(135 40 40)" />
          <text x="40" y="45" text-anchor="middle" font-family="Chakra Petch" font-weight="700" font-size="17" fill="#E2E8F0">{{ g.value }}</text>
        </svg>
        <span class="mt-1 text-center text-[11px] leading-tight min-[400px]:text-xs sm:text-sm text-ink">{{ g.label }}</span>
        <span class="text-xs" :style="{ color: g.color }">{{ g.level }}</span>
      </div>
    </div>

    <div v-if="r.features?.length" class="mt-6">
      <h4 class="text-sm font-bold text-dim">路线特点</h4>
      <ul class="mt-2 space-y-2">
        <li v-for="f in r.features" :key="f" class="flex gap-2 leading-relaxed"><LucideIcon name="check" class="mt-1 h-4 w-4 shrink-0 text-ember" /><span class="min-w-0">{{ f }}</span></li>
      </ul>
    </div>

    <div v-if="r.time" class="mt-6 flex items-center gap-3 rounded-lg bg-ember/10 px-4 py-3">
      <LucideIcon :name="r.timeIcon || 'clock'" class="h-5 w-5 shrink-0 text-ember" />
      <div class="min-w-0"><p class="text-xs text-dim">最佳驾驶时段</p><p class="font-display font-bold text-ink">{{ r.time }}</p></div>
    </div>

    <div v-if="r.tips?.length" class="mt-4 rounded-lg border border-caution/30 bg-caution/5 px-4 py-3">
      <p class="flex items-center gap-2 text-sm font-bold text-caution"><LucideIcon name="triangle-alert" class="h-4 w-4" />驾驶贴士</p>
      <ul class="mt-2 space-y-1.5 text-sm leading-relaxed text-ink/85">
        <li v-for="t in r.tips" :key="t" class="flex gap-2"><span aria-hidden="true">·</span><span class="min-w-0">{{ t }}</span></li>
      </ul>
    </div>
  </article>
</template>
