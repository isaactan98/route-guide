<script setup lang="ts">
usePageSeo({
  title: '车友路线指南',
  description: '本地车友整理的驾驶路线指南合集：Solo Run 散心路线与 Convoy 车队路线。',
  path: '/'
})
const list = guides.map(g => ({
  ...g,
  hasSolo: g.routes.some(r => r.type === 'solo'),
  hasConvoy: g.routes.some(r => r.type === 'convoy')
}))
</script>

<template>
  <div>
    <header class="carbon relative overflow-hidden border-b border-rim">
      <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-redline via-ember to-transparent" />
      <div class="mx-auto max-w-6xl px-5 pt-12 pb-12 md:pt-20 md:pb-16">
        <p class="inline-flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1 text-sm text-ember font-display">
          <LucideIcon name="book-open" class="h-4 w-4 shrink-0" />路线指南合集
        </p>
        <h1 class="mt-5 font-black leading-[1.15] text-[2rem] sm:text-5xl tracking-tight">车友驾驶路线指南</h1>
        <p class="mt-3 font-display text-lg sm:text-xl text-dim">Driving &amp; Route Guides</p>
        <p class="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-ink/85">每一份指南对应一个出发地区，里面有路线地图、路线评分与安全须知。选一个开始。</p>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-5 py-12 md:py-16">
      <div class="flex items-baseline justify-between gap-4">
        <h2 class="text-2xl sm:text-3xl font-black">全部指南</h2>
        <p class="text-sm text-dim">{{ list.length }} 份</p>
      </div>
      <p v-if="!list.length" class="mt-8 text-dim">还没有指南。复制 guides/_template.yml 开始写第一份。</p>
      <div v-else class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <NuxtLink v-for="g in list" :key="g.id" :to="`/${g.id}`" class="group flex min-w-0 flex-col rounded-2xl border border-rim bg-panel p-6 sm:p-7 transition-colors hover:border-ember/60">
          <p class="inline-flex items-center gap-1.5 text-sm text-ember font-display"><LucideIcon name="map-pin" class="h-4 w-4 shrink-0" />{{ g.start }}</p>
          <h3 class="mt-3 text-xl sm:text-2xl font-black leading-snug break-words">
            <template v-for="(line, i) in g.title" :key="i"><br v-if="i">{{ line }}</template>
          </h3>
          <p v-if="g.subtitle" class="mt-1 font-display text-dim">{{ g.subtitle }}</p>
          <p v-if="g.intro" class="mt-4 leading-relaxed text-ink/80">{{ g.intro }}</p>
          <ul class="mt-5 space-y-2">
            <li v-for="r in g.routes" :key="r.id" class="flex min-w-0 items-center gap-3 text-sm">
              <span class="h-1.5 w-6 shrink-0 rounded-full" :style="{ background: r.color }" />
              <span class="truncate"><span class="font-display font-bold" :style="{ color: r.color }">{{ r.id }}</span> {{ r.name }}</span>
            </li>
          </ul>
          <div class="mt-6 flex flex-wrap items-center gap-2 text-xs">
            <span class="rounded-md bg-rim px-2.5 py-1 font-medium">{{ g.routes.length }} 条路线</span>
            <span v-if="g.hasSolo" class="rounded-md bg-rim px-2.5 py-1 font-medium">Solo run</span>
            <span v-if="g.hasConvoy" class="rounded-md bg-rim px-2.5 py-1 font-medium">Convoy</span>
            <span v-if="g.updated" class="ml-auto text-dim">更新：{{ g.updated }}</span>
          </div>
          <span class="mt-6 inline-flex items-center gap-1.5 font-bold text-ember">打开指南<LucideIcon name="arrow-right" class="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
        </NuxtLink>
      </div>
    </main>

    <SiteFooter note="本站为车友经验分享，不鼓励任何形式的公路竞速。路况、封路与执法情况随时可能改变，请以官方与导航信息为准。遵守速限，驾驶责任自负。" />
  </div>
</template>
