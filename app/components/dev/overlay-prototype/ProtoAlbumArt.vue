<script setup lang="ts">
// Crisp local album art for the overlay prototype (works offline in OBS / dev).
defineProps<{
  tone?: 'warm' | 'midnight' | 'arcade' | 'pastel';
}>();
</script>

<template>
  <svg viewBox="0 0 80 80" fill="none" class="size-full" aria-hidden="true">
    <defs>
      <linearGradient id="proto-art-warm" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#1e1b2e" />
        <stop offset="55%" stop-color="#5a2a3f" />
        <stop offset="100%" stop-color="#ff7a2f" />
      </linearGradient>
      <linearGradient id="proto-art-midnight" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#0f172a" />
        <stop offset="60%" stop-color="#2e3159" />
        <stop offset="100%" stop-color="#d4a85a" />
      </linearGradient>
      <linearGradient id="proto-art-arcade" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ff5c28" />
        <stop offset="100%" stop-color="#19e6b4" />
      </linearGradient>
      <linearGradient id="proto-art-pastel" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#2b2630" />
        <stop offset="55%" stop-color="#7c5674" />
        <stop offset="100%" stop-color="#e08aa4" />
      </linearGradient>
    </defs>

    <rect
      width="80"
      height="80"
      :fill="
        tone === 'midnight'
          ? 'url(#proto-art-midnight)'
          : tone === 'arcade'
            ? 'url(#proto-art-arcade)'
            : tone === 'pastel'
              ? 'url(#proto-art-pastel)'
              : 'url(#proto-art-warm)'
      "
    />
    <circle cx="40" cy="40" r="24" fill="rgba(255,255,255,0.14)" />
    <circle cx="40" cy="40" r="15" fill="rgba(10,10,18,0.45)" />
    <!-- Minimal fox ears + silhouette -->
    <path
      d="M27 50L31 30L40 39L49 30L53 50C49 56 31 56 27 50Z"
      :fill="tone === 'arcade' ? '#12101a' : '#fff5e4'"
      fill-opacity="0.92"
    />
    <circle cx="35.5" cy="44" r="1.8" :fill="tone === 'arcade' ? '#19e6b4' : '#1b1824'" />
    <circle cx="44.5" cy="44" r="1.8" :fill="tone === 'arcade' ? '#19e6b4' : '#1b1824'" />
    <path d="M38 48.5L40 50.5L42 48.5" stroke="#ff7a2f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>
