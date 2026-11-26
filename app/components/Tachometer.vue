<script setup lang="ts">
const cx = 150, cy = 160, R = 118
const toXY = (deg: number, r: number) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)] as const
const rpmToDeg = (rpm: number) => -120 + 240 * (rpm / 8)
const arcPath = (a: number, b: number, r: number) => {
  const [x1, y1] = toXY(a, r), [x2, y2] = toXY(b, r)
  return `M ${x1} ${y1} A ${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2} ${y2}`
}
const ticks = Array.from({ length: 17 }, (_, k) => {
  const i = k * 5, rpm = i / 10, deg = rpmToDeg(rpm), major = i % 10 === 0, red = rpm >= 6.5
  const [x1, y1] = toXY(deg, R - 4), [x2, y2] = toXY(deg, R - (major ? 18 : 10)), [tx, ty] = toXY(deg, R - 32)
  return { rpm, major, red, x1, y1, x2, y2, tx, ty }
})
const lights = ['bg-emerald-400', 'bg-emerald-400', 'bg-caution', 'bg-caution', 'bg-redline', 'bg-redline']
const revved = ref(false)
const lit = ref(0)
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { revved.value = true; lit.value = 6; return }
  setTimeout(() => {
    revved.value = true
    lights.forEach((_, i) => setTimeout(() => { lit.value = i + 1 }, 250 + i * 160))
  }, 350)
})
defineProps<{ caption?: string }>()
</script>

<template>
  <figure class="mx-auto w-full max-w-[280px] sm:max-w-[340px]" aria-hidden="true">
    <div class="mb-3 flex justify-center gap-1.5">
      <span v-for="(c, i) in lights" :key="i" class="shift-light h-2.5 w-6 rounded-sm" :class="[c, { on: i < lit }]" />
    </div>
    <svg viewBox="0 0 300 270" class="block w-full h-auto">
      <defs>
        <radialGradient id="face" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stop-color="#162036" /><stop offset="100%" stop-color="#090D16" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="160" r="132" fill="url(#face)" stroke="#1E293B" stroke-width="2" />
      <path :d="arcPath(-120, rpmToDeg(6.5), R)" fill="none" stroke="#1E293B" stroke-width="6" />
      <path :d="arcPath(rpmToDeg(6.5), 120, R)" fill="none" stroke="#EF4444" stroke-width="6" />
      <template v-for="t in ticks" :key="t.rpm">
        <line :x1="t.x1" :y1="t.y1" :x2="t.x2" :y2="t.y2" :stroke="t.red ? '#EF4444' : '#94A3B8'" :stroke-width="t.major ? 2.5 : 1.2" />
        <text v-if="t.major" :x="t.tx" :y="t.ty + 5" text-anchor="middle" font-family="Chakra Petch" font-weight="700" font-size="15" :fill="t.red ? '#EF4444' : '#E2E8F0'">{{ t.rpm }}</text>
      </template>
      <text x="150" y="212" text-anchor="middle" fill="#94A3B8" font-family="Chakra Petch" font-size="11">x1000 r/min</text>
      <g class="needle" :class="{ revved }"><line x1="150" y1="172" x2="150" y2="52" stroke="#FF4500" stroke-width="3.5" stroke-linecap="round" /></g>
      <circle cx="150" cy="160" r="11" fill="#0F172A" stroke="#FF4500" stroke-width="2.5" />
    </svg>
    <figcaption v-if="caption" class="mt-2 text-center text-sm text-dim">{{ caption }}</figcaption>
  </figure>
</template>
