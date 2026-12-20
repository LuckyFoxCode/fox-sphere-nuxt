<script setup lang="ts">
// Логотип: лапка в плитке цвета акцента и название «Fox Sphere». Под текстом лежат две тонкие полоски кисти,
// синяя и жёлтая (цвета постоянные, от палитры не зависят). Полоски висят под словом и не занимают места,
// поэтому иконка и текст стоят по центру на одной линии. `plain` — без полосок (крупный заголовок главной:
// флаг один раз, в шапке). Неровный край и «щетину» даёт фильтр: турбулентность сдвигает контур.
defineProps<{ large?: boolean; plain?: boolean; label?: string }>();
const christmas = useSiteChristmas();
</script>

<template>
  <span class="inline-flex items-center" :class="large ? 'gap-4' : 'gap-2 sm:gap-2.5'">
    <span
      class="relative flex shrink-0 items-center justify-center bg-primary/15 text-primary ring-1 ring-primary/30"
      :class="large ? 'size-16 rounded-2xl sm:size-20' : 'size-8 rounded-lg'"
    >
      <SitePaw :class="large ? 'size-9 sm:size-11' : 'size-5'" />
      <!-- Праздничная тема: шапка Деда Мороза на уголке плитки -->
      <svg
        v-if="christmas"
        class="absolute -top-2.5 -left-2 -rotate-12"
        :class="large ? 'h-8 w-9 sm:h-10 sm:w-11' : 'h-5 w-6'"
        viewBox="0 0 30 24"
        aria-hidden="true"
      >
        <path d="M3 17 C5 6 14 2 24 8 C20 8 17 11 16 17 Z" fill="#b84452" />
        <path d="M3 17 C5 9 11 5.5 18 6.8 C14 7.8 11 11 10.5 17 Z" fill="#cf5f67" opacity="0.55" />
        <rect x="1.5" y="15.5" width="19" height="6" rx="3" fill="#e6edf4" />
        <circle cx="25" cy="8" r="3.4" fill="#e6edf4" />
      </svg>
    </span>
    <span class="relative inline-block leading-none whitespace-nowrap">
      <span
        class="font-bold text-highlighted"
        :class="large ? (label ? 'text-4xl sm:text-6xl' : 'text-5xl sm:text-6xl') : 'text-base min-[380px]:text-lg'"
      >
        {{ label ?? 'Fox Sphere' }}
      </span>
      <svg
        v-if="!plain"
        class="pointer-events-none absolute inset-x-0 top-full w-full"
        :class="large ? 'mt-1 h-5' : 'mt-0.5 h-3'"
        viewBox="0 0 160 20"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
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
