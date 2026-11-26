<script setup lang="ts">
defineProps<{ club?: string; note: string; credit?: string }>()
</script>

<template>
  <footer class="carbon border-t border-rim">
    <div class="mx-auto max-w-6xl px-5 py-12 text-center">
      <p class="font-display text-2xl sm:text-3xl font-bold">Drive safe, respect the roads.</p>
      <p v-if="club" class="mt-2 font-display text-ember text-lg">{{ club }}</p>
      <p class="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-dim">{{ note }}</p>
      <p v-if="credit" class="mt-4 text-xs text-dim/70">{{ credit }}</p>
    </div>
  </footer>
</template>
