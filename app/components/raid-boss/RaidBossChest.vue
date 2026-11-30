<script setup lang="ts">
// Сундук после победы над боссом: крышка откидывается, из-под неё лучи и монеты. Рисунок на SVG,
// без картинок: так же сделаны остальные значки оверлея.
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
      <g
        v-for="(coin, index) in 7"
        :key="index"
        class="coin"
        :style="{ '--dx': `${(index - 3) * 16}px`, animationDelay: `${600 + index * 90}ms` }"
      >
        <circle
          cx="80"
          cy="64"
          r="8"
          fill="#ffd066"
          stroke="#7a5a1e"
          stroke-width="2"
        />
      </g>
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
        y="76"
        width="20"
        height="22"
        rx="4"
        fill="#ffd066"
        stroke="#3a2418"
        stroke-width="3"
      />
      <g class="lid">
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
  top: 30%;
  width: 220px;
  height: 220px;
  translate: -50% -50%;
  background: radial-gradient(circle, rgba(255, 214, 120, 0.85), transparent 65%);
  animation: fade 500ms 450ms ease-out both;
}
.lid {
  transform-box: fill-box;
  transform-origin: 8% 100%;
  animation: open 520ms 450ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.coin {
  opacity: 0;
  animation: pop 1100ms ease-out both;
}
.chest {
  animation: rise 500ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes open {
  to {
    transform: rotate(-62deg);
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
  .lid {
    transform: rotate(-62deg);
  }
}
</style>
