<script setup lang="ts">
// Логотип: лапка в плитке цвета акцента и название «Fox Sphere». В шапке под нижней частью букв лежит
// мазок кисти, как маркер: синий и жёлтый, цвета постоянные и от палитры не зависят. Текст лежит поверх мазка.
// `plain` — без мазка (крупный заголовок главной: флаг один раз, в шапке, больше не повторяем).
// Текстуру и неровный край даёт фильтр: турбулентность сдвигает контур и светлит «прожилки» кисти.
defineProps<{ large?: boolean; plain?: boolean }>();
</script>

<template>
  <span class="inline-flex items-center" :class="large ? 'gap-4' : 'gap-2.5'">
    <span
      class="flex shrink-0 items-center justify-center bg-primary/15 text-primary ring-1 ring-primary/30"
      :class="large ? 'size-16 rounded-2xl sm:size-20' : 'size-8 rounded-lg'"
    >
      <UIcon name="i-lucide-paw-print" :class="large ? 'size-9 sm:size-11' : 'size-5'" />
    </span>
    <span class="relative inline-block leading-none whitespace-nowrap" :class="large ? 'px-1' : 'px-3 py-2'">
      <svg
        v-if="!plain"
        class="pointer-events-none absolute -inset-x-2 -inset-y-1 h-[calc(100%+0.5rem)] w-[calc(100%+1rem)]"
        viewBox="0 0 300 64"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <filter id="paint" x="-3%" y="-15%" width="106%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.22" numOctaves="3" seed="4" result="streak" />
            <feColorMatrix in="streak" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -.55" result="light" />
            <feTurbulence type="fractalNoise" baseFrequency="0.01 0.35" numOctaves="2" seed="9" result="n2" />
            <feDisplacementMap in="SourceGraphic" in2="n2" scale="9" result="rough" />
            <feComposite in="light" in2="rough" operator="in" result="hl" />
            <feComponentTransfer in="hl" result="hl2"><feFuncA type="linear" slope=".35" /></feComponentTransfer>
            <feMerge><feMergeNode in="rough" /><feMergeNode in="hl2" /></feMerge>
          </filter>
        </defs>
        <g filter="url(#paint)">
          <path fill="#0057b7" d="M2 26C70 18 210 18 298 36C200 32 70 34 6 42C0 36 0 30 2 26Z" />
          <path fill="#ffd700" d="M6 40C80 34 215 34 298 38C230 50 110 62 12 58C5 52 3 46 6 40Z" />
        </g>
      </svg>
      <span
        class="relative font-bold text-highlighted"
        :class="[large ? 'text-5xl sm:text-6xl' : 'text-lg', !plain && '[text-shadow:0_1px_3px_rgb(0_0_0/0.8),0_0_2px_rgb(0_0_0/0.8)]']"
      >
        Fox Sphere
      </span>
    </span>
  </span>
</template>
