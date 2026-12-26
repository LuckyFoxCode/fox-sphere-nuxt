<script setup lang="ts">
// Сундук после победы над боссом: крышка откидывается назад по задним петлям (замок спереди),
// открывая нутро с горой золота, лучи света и вылетающие вверх монеты.
</script>

<template>
  <div
    class="chest relative h-24 w-32"
    aria-hidden="true"
  >
    <span class="glow" />
    <svg
      viewBox="0 0 160 128"
      class="relative h-full w-full overflow-visible"
    >
      <!-- Откинутая назад крышка (видна изнутри): появляется, когда передняя крышка переваливает за верх -->
      <g class="lid-open">
        <path
          d="M28 62 C24 30 40 12 80 12 C120 12 136 30 132 62 Z"
          fill="#6e432b"
          stroke="#3a2418"
          stroke-width="4"
        />
        <path
          d="M36 58 C33 34 46 20 80 20 C114 20 127 34 124 58 Z"
          fill="#4a281d"
        />
        <rect
          x="28"
          y="54"
          width="104"
          height="7"
          fill="#c9a24a"
          stroke="#3a2418"
          stroke-width="2"
        />
      </g>

      <!-- Тёмное нутро сундука и горка золота, открывающиеся под крышкой -->
      <g class="treasure">
        <path
          d="M24 64 L29 56 H131 L136 64 Z"
          fill="#351d15"
          stroke="#3a2418"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <path
          d="M34 63 Q44 46 64 52 Q80 38 98 51 Q116 45 126 63 Z"
          fill="#ffd066"
          stroke="#7a5a1e"
          stroke-width="2.5"
        />
        <circle cx="58" cy="57" r="5" fill="#ffe599" stroke="#7a5a1e" stroke-width="1.5" />
        <circle cx="80" cy="51" r="6" fill="#ffe599" stroke="#7a5a1e" stroke-width="1.5" />
        <circle cx="102" cy="56" r="5" fill="#ffe599" stroke="#7a5a1e" stroke-width="1.5" />
      </g>

      <!-- Монеты, вылетающие из открытого сундука -->
      <g
        v-for="(coin, index) in 7"
        :key="index"
        class="coin"
        :style="{ '--dx': `${(index - 3) * 16}px`, animationDelay: `${620 + index * 90}ms` }"
      >
        <circle
          cx="80"
          cy="58"
          r="8"
          fill="#ffd066"
          stroke="#7a5a1e"
          stroke-width="2"
        />
      </g>

      <!-- Нижний короб сундука и замок спереди -->
      <rect
        x="24"
        y="62"
        width="112"
        height="52"
        rx="8"
        fill="#8a5a3b"
        stroke="#3a2418"
        stroke-width="4"
      />
      <rect
        x="24"
        y="80"
        width="112"
        height="8"
        fill="#c9a24a"
      />
      <rect
        x="70"
        y="74"
        width="20"
        height="22"
        rx="4"
        fill="#ffd066"
        stroke="#3a2418"
        stroke-width="3"
      />
      <circle cx="80" cy="84" r="2.5" fill="#3a2418" />
      <rect x="78.8" y="85" width="2.4" height="5" rx="1" fill="#3a2418" />

      <!-- Закрытая крышка спереди: складывается вверх к задним петлям -->
      <g class="lid-closed">
        <path
          d="M24 64 Q24 24 80 24 Q136 24 136 64 Z"
          fill="#a06c46"
          stroke="#3a2418"
          stroke-width="4"
        />
        <rect
          x="24"
          y="56"
          width="112"
          height="8"
          fill="#c9a24a"
        />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.glow {
  position: absolute;
  left: 50%;
  top: 32%;
  width: 220px;
  height: 220px;
  translate: -50% -50%;
  background: radial-gradient(circle, rgba(255, 214, 120, 0.85), transparent 65%);
  animation: fade 500ms 520ms ease-out both;
}
.lid-closed {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: lid-flip-away 220ms 420ms ease-in forwards;
}
.lid-open {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  opacity: 0;
  animation: lid-flip-back 340ms 600ms cubic-bezier(0.34, 1.45, 0.64, 1) forwards;
}
.treasure {
  opacity: 0;
  animation: fade 220ms 580ms ease-out forwards;
}
.coin {
  opacity: 0;
  animation: pop 1100ms ease-out both;
}
.chest {
  animation: rise 500ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes lid-flip-away {
  0% {
    opacity: 1;
    transform: scaleY(1) scaleX(1);
  }
  100% {
    opacity: 0;
    transform: scaleY(0.08) scaleX(0.95);
  }
}
@keyframes lid-flip-back {
  0% {
    opacity: 0;
    transform: scaleY(0.1) scaleX(0.95);
  }
  15% {
    opacity: 1;
  }
  100% {
    opacity: 1;
    transform: scaleY(1) scaleX(1);
  }
}
@keyframes pop {
  0% {
    opacity: 1;
    transform: translate(0, 0);
  }
  100% {
    opacity: 0;
    transform: translate(var(--dx), -86px);
  }
}
@keyframes fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(30px) scale(0.7);
  }
}
@media (prefers-reduced-motion: reduce) {
  .chest,
  .chest * {
    animation: none !important;
  }
  .lid-closed {
    opacity: 0;
  }
  .lid-open,
  .treasure,
  .glow {
    opacity: 1;
  }
}
</style>
