<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number; statusMessage?: string } }>()
const is404 = props.error?.statusCode === 404
useSeoMeta({ title: is404 ? '找不到页面' : '出错了', robots: 'noindex' })
</script>

<template>
  <div class="carbon min-h-screen">
    <div class="mx-auto max-w-xl px-5 py-24 text-center">
      <p class="font-display text-ember text-lg">{{ error?.statusCode || 500 }}</p>
      <h1 class="mt-3 text-2xl font-black">{{ is404 ? '找不到这份路线指南' : '页面出错了' }}</h1>
      <p class="mt-3 text-dim leading-relaxed">{{ is404 ? '网址可能打错了，或者这份指南已经改名。' : '请稍后再试。' }}</p>
      <a href="/" class="mt-8 inline-flex items-center gap-2 rounded-lg bg-ember px-5 py-3 font-bold text-pit">回到全部指南</a>
    </div>
  </div>
</template>
