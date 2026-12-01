<script setup lang="ts">
// Логотип: название и два мазка кисти под ним, синий и жёлтый. Цвета мазков постоянные, от палитры не зависят.
// Неровный край и «щетину» даёт фильтр (турбулентность сдвигает контур), сами мазки заданы заливкой.
defineProps<{ large?: boolean }>();
</script>

<template>
  <span class="relative inline-flex flex-col items-start leading-none">
    <span class="font-bold text-highlighted" :class="large ? 'text-5xl sm:text-6xl' : 'text-lg'">Foxsphere</span>
    <svg
      class="w-full"
      :class="large ? 'mt-1 h-5' : '-mt-0.5 h-2'"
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
        <path fill="#0057b7" d="M1 3.2C22 0.6 58 1.6 92 1.9S146 0.8 159 2.4C150 6.4 118 5.8 80 6.2S22 7.2 1 6Z" />
        <path fill="#ffd700" d="M3 11.2C30 8.8 66 10.2 98 10.4S150 9.6 157 11C148 15.2 112 14.6 76 15S28 16 3 14.6Z" />
      </g>
    </svg>
  </span>
</template>
