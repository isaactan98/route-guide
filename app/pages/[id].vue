<script setup lang="ts">
import type { RouteInfo } from '~/utils/guides'

const route = useRoute()
const g = findGuide(String(route.params.id))
if (!g) throw createError({ statusCode: 404, statusMessage: '找不到这份路线指南', fatal: true })

usePageSeo({ title: g.title.join(' '), description: g.description || g.intro, image: g.cover, path: `/${g.id}` })

const TYPE_LABEL: Record<string, string> = { solo: 'Solo run', convoy: 'Convoy' }
const TONES = {
  redline: { border: 'border-redline/50', bar: 'bg-redline', text: 'text-redline' },
  caution: { border: 'border-caution/40', bar: 'bg-caution', text: 'text-caution' },
  ember: { border: 'border-ember/40', bar: 'bg-ember', text: 'text-ember' }
}
const CN_NUM = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十']
const routesTitle = g.routes.length <= 10 ? `${CN_NUM[g.routes.length]}条路线` : `${g.routes.length} 条路线`

const types = [...new Set(g.routes.map(r => r.type))].filter(t => TYPE_LABEL[t])
const filter = ref('all')
const shown = computed(() => g.routes.filter(r => filter.value === 'all' || r.type === filter.value))

const info = reactive<Record<string, RouteInfo | null | 'pending'>>({})
const mapRef = ref<{ focus: (id: string) => void }>()
function focusOnMap(id: string) {
  document.getElementById('map')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  mapRef.value?.focus(id)
}
const credit = `地图数据 © OpenStreetMap contributors，路线规划 OSRM。${g.updated ? '最后更新：' + g.updated : ''}`
</script>

<template>
  <div>
    <!-- ============ HERO ============ -->
    <header class="carbon relative overflow-hidden border-b border-rim">
      <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-redline via-ember to-transparent" />
      <div class="mx-auto max-w-6xl px-5 pt-5">
        <NuxtLink to="/" class="inline-flex items-center gap-1.5 text-sm text-dim hover:text-ink transition-colors">
          <LucideIcon name="chevron-left" class="h-4 w-4" />全部指南
        </NuxtLink>
      </div>
      <div class="mx-auto max-w-6xl px-5 pt-8 pb-14 md:pt-14 md:pb-20 grid gap-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] md:items-center">
        <div class="min-w-0">
          <p v-if="g.start" class="inline-flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1 text-sm text-ember font-display">
            <LucideIcon name="map-pin" class="h-4 w-4 shrink-0" />起点：{{ g.start }}
          </p>
          <h1 class="mt-5 font-black leading-[1.15] text-[1.9rem] min-[380px]:text-[2.2rem] sm:text-5xl md:text-[3.2rem] lg:text-[3.4rem] tracking-tight break-words">
            <template v-for="(line, i) in g.title" :key="i"><br v-if="i">{{ line }}</template>
          </h1>
          <p v-if="g.subtitle" class="mt-3 font-display text-lg sm:text-xl text-dim">{{ g.subtitle }}</p>
          <p v-if="g.intro" class="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-ink/85">{{ g.intro }}</p>
          <div class="mt-8 grid grid-cols-1 gap-3 min-[400px]:flex">
            <a href="#map" class="inline-flex whitespace-nowrap min-[400px]:flex-1 sm:flex-none justify-center items-center gap-2 rounded-lg bg-ember px-5 py-3 font-bold text-pit hover:bg-[#ff6a33] transition-colors">
              <LucideIcon name="map" class="h-5 w-5" />打开路线地图
            </a>
            <a href="#safety" class="inline-flex whitespace-nowrap min-[400px]:flex-1 sm:flex-none justify-center items-center gap-2 rounded-lg border border-rim bg-panel px-5 py-3 font-bold text-ink hover:border-redline/60 transition-colors">
              <LucideIcon name="shield-alert" class="h-5 w-5 text-redline" />出发前必读
            </a>
          </div>
        </div>
        <Tachometer :caption="g.heroCaption" />
      </div>
    </header>

    <main>
      <!-- ============ MAP ============ -->
      <section id="map" class="mx-auto max-w-6xl px-5 pt-14 md:pt-20">
        <h2 class="text-2xl sm:text-3xl font-black">路线地图</h2>
        <p class="mt-2 max-w-2xl text-dim leading-relaxed">
          线路由开源路线引擎 OSRM 按真实地标自动规划，走的是 OpenStreetMap 上的实际道路，但不一定是车友习惯走的那条小路。上传你自己录的 GPX 轨迹，就能叠加真实跑过的线。
        </p>
        <ClientOnly>
          <RouteMap ref="mapRef" :routes="g.routes" @info="(id, d) => (info[id] = d)" />
          <template #fallback>
            <div class="mt-8 h-[56vh] min-h-[320px] max-h-[560px] rounded-2xl border border-rim bg-panel" />
          </template>
        </ClientOnly>
      </section>

      <!-- ============ ROUTES ============ -->
      <section id="routes" class="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <div class="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div class="min-w-0">
            <h2 class="text-2xl sm:text-3xl font-black">{{ routesTitle }}</h2>
            <p class="mt-2 text-dim max-w-lg">参数为车友主观评分，非官方数据。出发前请用 Waze / Google Maps 确认实际路况与封路信息。</p>
          </div>
          <div v-if="types.length >= 2" class="grid w-full rounded-lg border border-rim bg-panel p-1 md:inline-grid md:w-auto" :style="{ gridTemplateColumns: `repeat(${types.length + 1}, minmax(0, 1fr))` }" role="group" aria-label="筛选路线">
            <button v-for="[k, label] in [['all', '全部'], ...types.map(t => [t, TYPE_LABEL[t]])]" :key="k" type="button" :aria-pressed="filter === k"
              class="rounded-md px-3 sm:px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors" :class="filter === k ? 'bg-ember text-pit' : 'text-dim hover:text-ink'"
              @click="filter = k!">{{ label }}</button>
          </div>
        </div>
        <div class="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <RouteCard v-for="r in shown" :key="r.id" :route="r" :info="info[r.id]" @focus="focusOnMap" />
        </div>
      </section>

      <!-- ============ SAFETY ============ -->
      <section v-if="g.safety.length" id="safety" class="border-y border-rim bg-panel/60">
        <div class="mx-auto max-w-6xl px-5 py-14 md:py-20">
          <div class="flex items-center gap-3">
            <span class="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-redline/15 text-redline"><LucideIcon name="triangle-alert" class="h-6 w-6" /></span>
            <h2 class="text-2xl sm:text-3xl font-black">警示与安全须知</h2>
          </div>
          <div class="mt-8 grid gap-5 md:grid-cols-3">
            <article v-for="s in g.safety" :key="s.title" class="relative min-w-0 rounded-xl border bg-pit p-6" :class="(TONES[s.tone!] || TONES.ember).border">
              <div class="absolute left-0 top-6 bottom-6 w-1 rounded-r" :class="(TONES[s.tone!] || TONES.ember).bar" />
              <LucideIcon :name="s.icon || 'triangle-alert'" class="h-7 w-7" :class="(TONES[s.tone!] || TONES.ember).text" />
              <h3 class="mt-4 text-lg font-bold">{{ s.title }}</h3>
              <p class="mt-2 leading-relaxed text-ink/80">{{ s.body }}</p>
              <p v-if="s.note" class="mt-3 text-sm text-dim">{{ s.note }}</p>
              <a v-if="s.source" class="mt-3 inline-block text-sm text-ember underline underline-offset-4" :href="s.source.url" target="_blank" rel="noopener">{{ s.source.label || s.source.url }}</a>
            </article>
          </div>
        </div>
      </section>

      <!-- ============ CHECKLIST ============ -->
      <section v-if="g.checklist.length" class="mx-auto max-w-6xl px-5 py-14 md:py-16">
        <h2 class="text-xl sm:text-2xl font-black">出车前 60 秒检查</h2>
        <ul class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <li v-for="c in g.checklist" :key="c.text" class="flex items-start gap-3 rounded-lg border border-rim bg-panel p-4">
            <LucideIcon :name="c.icon || 'check'" class="mt-0.5 h-5 w-5 shrink-0 text-ember" /><span>{{ c.text }}</span>
          </li>
        </ul>
      </section>
    </main>

    <SiteFooter :club="g.club" :credit="credit" note="本页为车友经验分享，不鼓励任何形式的公路竞速。路况、封路与执法情况随时可能改变，请以官方与导航信息为准。遵守速限，驾驶责任自负。" />
  </div>
</template>
