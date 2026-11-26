<!-- 指南 YAML 里写的图标名（icon / timeIcon）要在下面这个列表里。
     想用别的图标：到 https://lucide.dev 找名字，把它加进 import 和 ICONS 两处。 -->
<script setup lang="ts">
import {
  ArrowRight, BookOpen, Camera, Car, Check, ChevronLeft, CircleGauge, Clock, CloudRain, Coffee,
  Construction, Flag, Fuel, Gauge, Hand, Info, Lightbulb, Map, MapPin, Mountain, Moon, Navigation,
  Navigation2, OctagonX, Route, Scan, ShieldAlert, Smartphone, Sun, Sunrise, Sunset, Timer, Trees,
  TriangleAlert, Upload, Users, VolumeX, Waves, Wrench
} from '@lucide/vue'

const ICONS: Record<string, any> = {
  'arrow-right': ArrowRight, 'book-open': BookOpen, camera: Camera, car: Car, check: Check,
  'chevron-left': ChevronLeft, 'circle-gauge': CircleGauge, clock: Clock, 'cloud-rain': CloudRain,
  coffee: Coffee, construction: Construction, flag: Flag, fuel: Fuel, gauge: Gauge, hand: Hand,
  info: Info, lightbulb: Lightbulb, map: Map, 'map-pin': MapPin, mountain: Mountain, moon: Moon,
  navigation: Navigation, 'navigation-2': Navigation2, 'octagon-x': OctagonX, route: Route, scan: Scan,
  'shield-alert': ShieldAlert, smartphone: Smartphone, sun: Sun, sunrise: Sunrise, sunset: Sunset,
  timer: Timer, trees: Trees, 'triangle-alert': TriangleAlert, upload: Upload, users: Users,
  'volume-x': VolumeX, waves: Waves, wrench: Wrench
}

const props = defineProps<{ name?: string }>()
const icon = computed(() => ICONS[props.name || ''] || Info)
if (import.meta.dev && props.name && !ICONS[props.name]) console.warn(`[LucideIcon] 没有 “${props.name}” 这个图标，请加进 app/components/LucideIcon.vue`)
</script>

<template>
  <component :is="icon" aria-hidden="true" />
</template>
