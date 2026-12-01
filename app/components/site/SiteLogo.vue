<script setup lang="ts">
// Логотип: лапка в плитке цвета акцента, название «Fox Sphere» и два мазка кисти под ним, синий и жёлтый.
// Цвета мазков постоянные, от палитры не зависят. Неровный край и «щетину» даёт фильтр (турбулентность
// сдвигает контур), сами мазки заданы заливкой. Мазок растягивается на ширину слова, поэтому высоту
// в шапке берём побольше: на 8 px он слипался в тонкую линию.
defineProps<{ large?: boolean }>();
</script>

<template>
  <span class="inline-flex items-center" :class="large ? 'gap-4' : 'gap-2.5'">
    <span
      class="flex shrink-0 items-center justify-center bg-primary/15 text-primary ring-1 ring-primary/30"
      :class="large ? 'size-16 rounded-2xl sm:size-20' : 'size-8 rounded-lg'"
    >
      <UIcon name="i-lucide-paw-print" :class="large ? 'size-9 sm:size-11' : 'size-5'" />
    </span>
    <span class="inline-flex flex-col items-stretch leading-none">
      <span class="font-bold whitespace-nowrap text-highlighted" :class="large ? 'text-5xl sm:text-6xl' : 'text-lg'">
        Fox Sphere
      </span>
      <svg :class="large ? 'mt-1.5 h-6' : 'mt-1 h-3.5'" class="w-full" viewBox="0 0 160 20" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <filter id="brush" x="-5%" y="-40%" width="110%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency="0.015 0.7" numOctaves="2" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" />
          </filter>
        </defs>
        <g filter="url(#brush)">
          <path fill="#0057b7" d="M1 2.2C22 -0.6 58 0.6 92 0.9S146 -0.4 159 1.6C150 7.4 118 6.8 80 7.2S22 8.4 1 7Z" />
          <path fill="#ffd700" d="M3 11.2C30 8.6 66 10 98 10.2S150 9.4 157 10.8C148 16.4 112 15.8 76 16.2S28 17.4 3 15.8Z" />
        </g>
      </svg>
    </span>
  </span>
</template>
