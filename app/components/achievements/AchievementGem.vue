<script setup lang="ts">
// Значок со своей оправой: башня это арка с кладкой и искрами вверх, босс шестигранник с красным
// пульсом и дымом, уровень щит с бегущими вверх шевронами, отряд вымпел с тремя звёздами по кругу.
// Ступень редкости остаётся той же: цвет и ход канта, свечение, лучи с четвёртой ступени.
import { artShapes } from '~/utils/achievementArt';
import { achievementAccent, type AchievementFrame } from '~/utils/achievements';
import type { ArtShape } from '~/utils/roulette/art';

const props = defineProps<{ category: string; rarity: number; frame: AchievementFrame }>();

const shapes = computed<ArtShape[]>(() => artShapes(props.category, props.rarity));
const silhouette = computed(() => shapes.value.filter((shape) => shape.solid !== false));
const strokeOf = (shape: ArtShape): string => shape.stroke ?? (shape.solid === false ? 'none' : '#2b2630');
</script>

<template>
  <div
    class="gem"
    :class="[`frame-${frame}`, `gem-tier-${rarity}`]"
    :style="{ '--accent': achievementAccent(rarity) }"
    aria-hidden="true"
  >
    <span class="halo"><span class="halo-shape" /></span>
    <span class="ring"><span class="spin" /></span>
    <span class="face">
      <span class="rays" />
      <span class="fx" />
      <span class="fx2" />
      <span v-if="frame === 'pennant' || rarity >= 5" class="orbit"><i /><i /><i /></span>
      <span v-if="rarity >= 4" class="sparks" />
      <svg viewBox="-6 -6 112 112" stroke-linecap="round" stroke-linejoin="round">
        <AchievementArtDefs />
        <g fill="#f4e8d4" stroke="#f4e8d4" stroke-width="9">
          <path v-for="(shape, index) in silhouette" :key="index" :d="shape.d" />
        </g>
        <path
          v-for="(shape, index) in shapes"
          :key="index"
          :d="shape.d"
          :fill="shape.fill ?? 'none'"
          :stroke="strokeOf(shape)"
          :stroke-width="shape.width ?? 2.5"
          :stroke-dasharray="shape.dash"
        />
      </svg>
      <i v-if="rarity >= 3" class="twinkle t1" />
      <i v-if="rarity >= 4" class="twinkle t2" />
    </span>
  </div>
</template>

<style scoped>
.gem {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0%20100V34A50%2034%200%200%201%20100%2034V100Z'/%3E%3C/svg%3E");
  --glow: 0px;
  --gap: 4px;
  position: relative;
  aspect-ratio: 1;
}
.frame-arch {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0%20100V34A50%2034%200%200%201%20100%2034V100Z'/%3E%3C/svg%3E");
}
.frame-hex {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M25%203L75%203L100%2050L75%2097L25%2097L0%2050Z'/%3E%3C/svg%3E");
}
.frame-shield {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0%206L50%200L100%206L100%2052L84%2078L50%20100L16%2078L0%2052Z'/%3E%3C/svg%3E");
}
.frame-pennant {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0%200H100V74L50%20100L0%2074Z'/%3E%3C/svg%3E");
}

.frame-diamond {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M50%200L100%2050L50%20100L0%2050Z'/%3E%3C/svg%3E");
}
.frame-octagon {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M30%200H70L100%2030V70L70%20100H30L0%2070V30Z'/%3E%3C/svg%3E");
}
.frame-kite {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M50%200L100%2036L50%20100L0%2036Z'/%3E%3C/svg%3E");
}
.frame-plaque {
  --mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0%2014Q50%200%20100%2014V86Q50%20100%200%2086Z'/%3E%3C/svg%3E");
}
.frame-crest {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M4%204L38%2012H62L96%204V56Q96%2086%2050%2098Q4%2086%204%2056Z'/%3E%3C/svg%3E");
}
.frame-rosette {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M50.0%205.0A11.5%2011.5%200%200%201%2069.5%209.5A11.5%2011.5%200%200%201%2085.2%2021.9A11.5%2011.5%200%200%201%2093.9%2040.0A11.5%2011.5%200%200%201%2093.9%2060.0A11.5%2011.5%200%200%201%2085.2%2078.1A11.5%2011.5%200%200%201%2069.5%2090.5A11.5%2011.5%200%200%201%2050.0%2095.0A11.5%2011.5%200%200%201%2030.5%2090.5A11.5%2011.5%200%200%201%2014.8%2078.1A11.5%2011.5%200%200%201%206.1%2060.0A11.5%2011.5%200%200%201%206.1%2040.0A11.5%2011.5%200%200%201%2014.8%2021.9A11.5%2011.5%200%200%201%2030.5%209.5A11.5%2011.5%200%200%201%2050.0%205.0Z'/%3E%3C/svg%3E");
}
.frame-spiked {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M50.0%200.0L63.8%2016.7L85.4%2014.6L83.3%2036.2L100.0%2050.0L83.3%2063.8L85.4%2085.4L63.8%2083.3L50.0%20100.0L36.2%2083.3L14.6%2085.4L16.7%2063.8L0.0%2050.0L16.7%2036.2L14.6%2014.6L36.2%2016.7Z'/%3E%3C/svg%3E");
}
.frame-lance {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M50%200Q88%2030%2088%2050Q88%2070%2050%20100Q12%2070%2012%2050Q12%2030%2050%200Z'/%3E%3C/svg%3E");
}
.frame-banner {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M6%200H94V100L50%2090L6%20100Z'/%3E%3C/svg%3E");
}
.frame-pentagon {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M50.0%204.0L96.6%2037.9L78.8%2092.6L21.2%2092.6L3.4%2037.9Z'/%3E%3C/svg%3E");
}
.frame-burst {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M50.0%200.0L60.6%2010.4L75.0%206.7L79.0%2021.0L93.3%2025.0L89.6%2039.4L100.0%2050.0L89.6%2060.6L93.3%2075.0L79.0%2079.0L75.0%2093.3L60.6%2089.6L50.0%20100.0L39.4%2089.6L25.0%2093.3L21.0%2079.0L6.7%2075.0L10.4%2060.6L0.0%2050.0L10.4%2039.4L6.7%2025.0L21.0%2021.0L25.0%206.7L39.4%2010.4Z'/%3E%3C/svg%3E");
}
.frame-heater {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M6%204H94V46Q94%2080%2050%2098Q6%2080%206%2046Z'/%3E%3C/svg%3E");
}

.frame-star6 {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M50.0%200.0L70.5%2014.5L93.3%2025.0L91.0%2050.0L93.3%2075.0L70.5%2085.5L50.0%20100.0L29.5%2085.5L6.7%2075.0L9.0%2050.0L6.7%2025.0L29.5%2014.5Z'/%3E%3C/svg%3E");
}
.frame-clover {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M24%2026a26%2026%200%201%200%2052%200a26%2026%200%201%200%20-52%200ZM48%2050a26%2026%200%201%200%2052%200a26%2026%200%201%200%20-52%200ZM24%2074a26%2026%200%201%200%2052%200a26%2026%200%201%200%20-52%200ZM0%2050a26%2026%200%201%200%2052%200a26%2026%200%201%200%20-52%200ZM26%2026H74V74H26Z'/%3E%3C/svg%3E");
}
.frame-ticket {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M8%200H92Q100%200%20100%208V38A12%2012%200%200%200%20100%2062V92Q100%20100%2092%20100H8Q0%20100%200%2092V62A12%2012%200%200%200%200%2038V8Q0%200%208%200Z'/%3E%3C/svg%3E");
}
.frame-cog {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M44.1%209.4L45.4%200.2L54.6%200.2L55.9%209.4L65.2%2011.9L70.9%204.6L78.9%209.2L75.4%2017.8L82.2%2024.6L90.8%2021.1L95.4%2029.1L88.1%2034.8L90.6%2044.1L99.8%2045.4L99.8%2054.6L90.6%2055.9L88.1%2065.2L95.4%2070.9L90.8%2078.9L82.2%2075.4L75.4%2082.2L78.9%2090.8L70.9%2095.4L65.2%2088.1L55.9%2090.6L54.6%2099.8L45.4%2099.8L44.1%2090.6L34.8%2088.1L29.1%2095.4L21.1%2090.8L24.6%2082.2L17.8%2075.4L9.2%2078.9L4.6%2070.9L11.9%2065.2L9.4%2055.9L0.2%2054.6L0.2%2045.4L9.4%2044.1L11.9%2034.8L4.6%2029.1L9.2%2021.1L17.8%2024.6L24.6%2017.8L21.1%209.2L29.1%204.6L34.8%2011.9Z'/%3E%3C/svg%3E");
}
.frame-slant {
  --mask: url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20100%20100'%20preserveAspectRatio='none'%3E%3Cpath%20d='M18%200H100L82%20100H0Z'/%3E%3C/svg%3E");
}

.frame-arch {
  --tint: #4a6fa5;
}
.frame-hex {
  --tint: #a33a4a;
}
.frame-shield {
  --tint: #3f8f7a;
}
.frame-pennant {
  --tint: #9a6a3a;
}
.frame-diamond {
  --tint: #7a4fb0;
}
.frame-octagon {
  --tint: #3a8aa8;
}
.frame-kite {
  --tint: #a8742a;
}
.frame-plaque {
  --tint: #6a5ab0;
}
.frame-crest {
  --tint: #8a2f3f;
}
.frame-rosette {
  --tint: #b08a2a;
}
.frame-spiked {
  --tint: #b0302f;
}
.frame-lance {
  --tint: #3a6ab0;
}
.frame-banner {
  --tint: #8a5ad0;
}
.frame-pentagon {
  --tint: #5a3a9a;
}
.frame-burst {
  --tint: #c0502a;
}
.frame-heater {
  --tint: #3a7a5a;
}
.frame-star6 {
  --tint: #c0407a;
}
.frame-clover {
  --tint: #2f8f58;
}
.frame-ticket {
  --tint: #b0802a;
}
.frame-cog {
  --tint: #a03a3a;
}
.frame-slant {
  --tint: #2a7ac0;
}

.halo {
  position: absolute;
  inset: 0;
  opacity: 0.9;
  filter: blur(calc(var(--glow) * 0.7));
}
.halo-shape {
  position: absolute;
  inset: 0;
  mask: var(--mask) center / 100% 100% no-repeat;
  -webkit-mask: var(--mask) center / 100% 100% no-repeat;
  background: color-mix(in oklab, var(--accent) 85%, transparent);
}
.ring,
.face {
  position: absolute;
  mask: var(--mask) center / 100% 100% no-repeat;
  -webkit-mask: var(--mask) center / 100% 100% no-repeat;
}
.ring {
  inset: 0;
  overflow: hidden;
  background: #dccbb2;
}
.face {
  inset: var(--gap);
  overflow: hidden;
  background: radial-gradient(circle at 50% 38%, color-mix(in oklab, var(--tint, var(--accent)) 52%, #1d1a22), #17141c 86%);
}
.face > svg {
  position: absolute;
  inset: 8%;
  width: 84%;
  height: 84%;
  filter: drop-shadow(0 3px 2px rgba(0, 0, 0, 0.45));
}
.rays,
.fx,
.fx2,
.orbit {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* Свой фон у каждой оправы */
.frame-arch .fx {
  opacity: 0.4;
  background:
    repeating-linear-gradient(0deg, color-mix(in oklab, var(--accent) 60%, transparent) 0 1.5px, transparent 1.5px 14px),
    repeating-linear-gradient(90deg, color-mix(in oklab, var(--accent) 60%, transparent) 0 1.5px, transparent 1.5px 22px);
}
.frame-arch .fx2 {
  background-image: radial-gradient(circle, #fff3c4 1.3px, transparent 1.7px);
  background-size: 17px 23px;
  opacity: 0.8;
  animation: rise 3.2s linear infinite;
}
.frame-hex .fx {
  background: radial-gradient(circle at 50% 55%, rgba(255, 70, 90, 0.75), transparent 62%);
  animation: pulse 2s ease-in-out infinite;
}
.frame-hex .fx2 {
  background:
    radial-gradient(circle at 25% 80%, rgba(255, 255, 255, 0.22) 0 18%, transparent 40%),
    radial-gradient(circle at 75% 85%, rgba(255, 255, 255, 0.18) 0 16%, transparent 38%);
  animation: smoke 4s ease-in-out infinite alternate;
}
.frame-shield .fx {
  opacity: 0.45;
  background:
    linear-gradient(135deg, transparent 44%, color-mix(in oklab, var(--accent) 80%, white) 46% 54%, transparent 56%) 0 0 / 28px 28px,
    linear-gradient(225deg, transparent 44%, color-mix(in oklab, var(--accent) 80%, white) 46% 54%, transparent 56%) 0 0 / 28px 28px;
  animation: climb 2.4s linear infinite;
}
.frame-pennant .fx {
  background:
    repeating-linear-gradient(90deg, color-mix(in oklab, var(--accent) 35%, transparent) 0 9px, transparent 9px 18px);
  opacity: 0.55;
  animation: sway 5s ease-in-out infinite alternate;
}
.orbit {
  animation: orbit 7s linear infinite;
}
.frame-diamond .fx {
  opacity: 0.4;
  background: repeating-linear-gradient(45deg, color-mix(in oklab, var(--accent) 70%, transparent) 0 1.5px, transparent 1.5px 16px);
  animation: slide 3s linear infinite;
}
.frame-diamond .fx2 {
  background: radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.28), transparent 55%);
  animation: pulse 2.4s ease-in-out infinite;
}
.frame-octagon .fx {
  opacity: 0.45;
  background: repeating-linear-gradient(0deg, color-mix(in oklab, var(--accent) 65%, transparent) 0 2px, transparent 2px 7px);
  animation: scan 1.2s linear infinite;
}
.frame-octagon .fx2 {
  background: linear-gradient(180deg, transparent 40%, rgba(122, 227, 255, 0.28) 50%, transparent 60%);
  animation: smoke 3s ease-in-out infinite alternate;
}
.frame-kite .fx {
  background: radial-gradient(circle at 50% 30%, color-mix(in oklab, var(--accent) 70%, white), transparent 60%);
  animation: pulse 2.2s ease-in-out infinite;
}
.frame-kite .fx2 {
  background-image: radial-gradient(circle, #fff3c4 1.3px, transparent 1.7px);
  background-size: 19px 26px;
  opacity: 0.7;
  animation: rise 3.6s linear infinite;
}
.frame-plaque .fx {
  opacity: 0.4;
  background: repeating-linear-gradient(90deg, color-mix(in oklab, var(--accent) 50%, transparent) 0 1.5px, transparent 1.5px 13px);
}
.frame-plaque .fx2 {
  background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.38) 50%, transparent 62%) 0 0 / 220% 100%;
  animation: sheen 3.4s ease-in-out infinite;
}
/* Фоны остальных оправ */
.frame-crest .fx {
  background: radial-gradient(circle at 50% 120%, rgba(255, 120, 90, 0.7), transparent 60%);
  animation: pulse 2.6s ease-in-out infinite;
}
.frame-crest .fx2 {
  background: repeating-linear-gradient(160deg, rgba(255, 255, 255, 0.1) 0 3px, transparent 3px 16px);
  animation: slide 5s linear infinite;
}
.frame-rosette .fx {
  background: repeating-conic-gradient(from 0deg, color-mix(in oklab, var(--accent) 40%, transparent) 0 8deg, transparent 8deg 24deg);
  animation: turn 24s linear infinite;
}
.frame-rosette .fx2 {
  background: radial-gradient(circle at 50% 50%, rgba(255, 240, 180, 0.35), transparent 60%);
  animation: pulse 3s ease-in-out infinite;
}
.frame-spiked .fx {
  background: radial-gradient(circle at 50% 50%, rgba(255, 80, 60, 0.6), transparent 66%);
  animation: pulse 1.6s ease-in-out infinite;
}
.frame-spiked .fx2 {
  background-image: radial-gradient(circle, #ffb0a0 1.4px, transparent 1.8px);
  background-size: 15px 21px;
  opacity: 0.7;
  animation: fall 2.4s linear infinite;
}
.frame-lance .fx {
  background: linear-gradient(180deg, transparent 30%, rgba(160, 210, 255, 0.35) 50%, transparent 70%);
  animation: smoke 3s ease-in-out infinite alternate;
}
.frame-lance .fx2 {
  background: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.12) 0 2px, transparent 2px 12px);
  animation: sway 4s ease-in-out infinite alternate;
}
.frame-banner .fx {
  background: repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.1) 0 3px, transparent 3px 14px);
  animation: climb 3s linear infinite;
}
.frame-banner .fx2 {
  background: linear-gradient(105deg, transparent 38%, rgba(255, 230, 160, 0.4) 50%, transparent 62%) 0 0 / 220% 100%;
  animation: sheen 3s ease-in-out infinite;
}
.frame-pentagon .fx {
  background: repeating-conic-gradient(from 0deg, color-mix(in oklab, var(--accent) 45%, transparent) 0 6deg, transparent 6deg 36deg);
  animation: turn 18s linear infinite reverse;
}
.frame-pentagon .fx2 {
  background: radial-gradient(circle at 50% 54%, rgba(190, 140, 255, 0.5), transparent 58%);
  animation: pulse 2.2s ease-in-out infinite;
}
.frame-burst .fx {
  background: repeating-conic-gradient(from 0deg, rgba(255, 190, 90, 0.4) 0 7deg, transparent 7deg 30deg);
  animation: turn 7s linear infinite;
}
.frame-burst .fx2 {
  background: radial-gradient(circle at 50% 50%, rgba(255, 240, 200, 0.5), transparent 52%);
  animation: pulse 1.2s ease-in-out infinite;
}
.frame-heater .fx {
  background: repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.09) 0 3px, transparent 3px 18px);
  animation: slide 4s linear infinite;
}
.frame-heater .fx2 {
  background: radial-gradient(circle at 50% 8%, rgba(160, 255, 200, 0.4), transparent 55%);
  animation: pulse 2.8s ease-in-out infinite;
}
.frame-star6 .fx {
  background: repeating-conic-gradient(from 0deg, rgba(255, 150, 210, 0.4) 0 10deg, transparent 10deg 30deg);
  animation: turn 12s linear infinite;
}
.frame-star6 .fx2 {
  background: radial-gradient(circle at 50% 50%, rgba(255, 230, 250, 0.45), transparent 54%);
  animation: pulse 1.8s ease-in-out infinite;
}
.frame-clover .fx {
  background: radial-gradient(circle at 30% 30%, rgba(120, 255, 170, 0.45), transparent 40%), radial-gradient(circle at 72% 70%, rgba(255, 230, 120, 0.4), transparent 40%);
  animation: smoke 3.4s ease-in-out infinite alternate;
}
.frame-clover .fx2 {
  background-image: radial-gradient(circle, #fff3c4 1.4px, transparent 1.8px);
  background-size: 18px 24px;
  opacity: 0.7;
  animation: rise 3s linear infinite;
}
.frame-ticket .fx {
  background: repeating-linear-gradient(90deg, rgba(255, 220, 140, 0.18) 0 2px, transparent 2px 10px);
}
.frame-ticket .fx2 {
  background: linear-gradient(105deg, transparent 38%, rgba(255, 240, 190, 0.45) 50%, transparent 62%) 0 0 / 220% 100%;
  animation: sheen 2.8s ease-in-out infinite;
}
.frame-cog .fx {
  background: repeating-conic-gradient(from 0deg, rgba(255, 120, 120, 0.3) 0 15deg, transparent 15deg 45deg);
  animation: turn 10s linear infinite;
}
.frame-cog .fx2 {
  background: radial-gradient(circle at 50% 50%, rgba(255, 220, 200, 0.35), transparent 50%);
  animation: pulse 2s ease-in-out infinite;
}
.frame-slant .fx {
  background: repeating-linear-gradient(75deg, rgba(120, 210, 255, 0.3) 0 3px, transparent 3px 18px);
  animation: slide 1.6s linear infinite;
}
.frame-slant .fx2 {
  background: radial-gradient(circle at 50% 50%, rgba(190, 240, 255, 0.5), transparent 50%);
  animation: flicker 1.1s steps(2, end) infinite;
}

/* Анимации ступеней: 1 покой, 2 дыхание ореола, 3 блик по лицу, 4 искры и парение, 5 радужный шимер */
.gem-tier-2 .halo,
.gem-tier-3 .halo,
.gem-tier-4 .halo,
.gem-tier-5 .halo {
  animation: breathe 3.2s ease-in-out infinite;
}
.gem-tier-3 .face::after,
.gem-tier-4 .face::after,
.gem-tier-5 .face::after {
  content: '';
  position: absolute;
  inset: -20%;
  pointer-events: none;
  background: linear-gradient(115deg, transparent 42%, rgba(255, 255, 255, 0.34) 50%, transparent 58%) 0 0 / 250% 100%;
  animation: sweep 4.2s ease-in-out infinite;
}
.gem-tier-4 .face::after {
  animation-duration: 3.2s;
}
.gem-tier-5 .face::after {
  animation-duration: 2.4s;
  background-image: linear-gradient(115deg, transparent 38%, rgba(255, 190, 240, 0.4) 46%, rgba(190, 240, 255, 0.45) 54%, transparent 62%);
}
.gem-tier-4 .halo,
.gem-tier-5 .halo {
  animation-duration: 2.2s;
}
.gem-tier-4 .face > svg {
  animation: bob 3.4s ease-in-out infinite;
}
.gem-tier-5 .face > svg {
  animation: bob 2.8s ease-in-out infinite, prism 4s ease-in-out infinite alternate;
}
.sparks {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    radial-gradient(circle, #fff6d2 1.2px, transparent 1.7px),
    radial-gradient(circle, rgba(255, 220, 140, 0.9) 1px, transparent 1.5px);
  background-size: 26px 34px, 19px 27px;
  background-position: 0 0, 9px 13px;
  animation: rise 2.6s linear infinite;
  opacity: 0.85;
}

.orbit i {
  position: absolute;
  width: 9%;
  height: 9%;
  background: #fff6d2;
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
}
.orbit i:nth-child(1) {
  top: 7%;
  left: 45%;
}
.orbit i:nth-child(2) {
  top: 62%;
  left: 10%;
}
.orbit i:nth-child(3) {
  top: 62%;
  right: 10%;
}

/* Ступени: кант и свечение */
.gem-tier-2 .ring {
  background: color-mix(in oklab, var(--accent) 78%, white);
}
.gem-tier-2 {
  --glow: 7px;
}
.gem-tier-3 {
  --glow: 11px;
}
.spin {
  position: absolute;
  inset: -50%;
}
.gem-tier-3 .spin {
  background: conic-gradient(#ecd2ff, #a255f0, #5f3fc4, #c47bff, #ff9be6, #a255f0, #ecd2ff);
  animation: turn 5s linear infinite;
}
.gem-tier-4 {
  --glow: 16px;
  --gap: 5px;
}
.gem-tier-4 .spin {
  background: conic-gradient(#fff3c4, #ffb52e, #b8681a, #ffd66b, #fffbe6, #e8901f, #fff3c4);
  animation: turn 3.6s linear infinite;
}
.gem-tier-5 {
  --glow: 22px;
  --gap: 5px;
}
.gem-tier-5 .spin {
  background: conic-gradient(#ff5f98, #ffb52e, #fff3a6, #6ff0c8, #6aa8ff, #c47bff, #ff5f98);
  animation: turn 2.4s linear infinite;
}
.gem-tier-5 .face {
  background: radial-gradient(circle at 50% 30%, color-mix(in oklab, var(--tint, #5a2748) 45%, #7a2d63), #2a1230 88%);
}
.gem-tier-4 .rays,
.gem-tier-5 .rays {
  inset: -40%;
  mask-image: radial-gradient(circle, black 16%, transparent 66%);
  background: repeating-conic-gradient(color-mix(in oklab, var(--accent) 50%, transparent) 0deg 9deg, transparent 9deg 22.5deg);
  animation: turn 16s linear infinite;
}

.twinkle {
  position: absolute;
  width: 10%;
  height: 10%;
  background: #fff6d2;
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
  animation: twinkle 2.2s ease-in-out infinite;
}
.t1 {
  top: 16%;
  left: 14%;
}
.t2 {
  right: 14%;
  bottom: 30%;
  animation-delay: 0.9s;
}

@keyframes turn {
  to {
    transform: rotate(360deg);
  }
}
@keyframes rise {
  to {
    background-position: 0 -23px;
  }
}
@keyframes slide {
  to {
    background-position: 22px 22px;
  }
}
@keyframes scan {
  to {
    background-position: 0 -7px;
  }
}
@keyframes sheen {
  from {
    background-position-x: 120%;
  }
  to {
    background-position-x: -120%;
  }
}
@keyframes climb {
  to {
    background-position: 0 -28px;
  }
}
@keyframes pulse {
  0%,
  100% {
    opacity: 0.35;
    transform: scale(0.92);
  }
  50% {
    opacity: 1;
    transform: scale(1.06);
  }
}
@keyframes smoke {
  from {
    transform: translate(-4%, 3%);
  }
  to {
    transform: translate(5%, -6%);
  }
}
@keyframes sway {
  from {
    background-position-x: 0;
  }
  to {
    background-position-x: 18px;
  }
}
@keyframes orbit {
  to {
    transform: rotate(360deg);
  }
}
@keyframes fall {
  to {
    background-position: 0 21px;
  }
}
@keyframes flicker {
  0% {
    opacity: 0.2;
  }
  50% {
    opacity: 0.9;
  }
  100% {
    opacity: 0.45;
  }
}
@keyframes breathe {
  0%,
  100% {
    opacity: 0.55;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.04);
  }
}
@keyframes sweep {
  from {
    background-position-x: 130%;
  }
  to {
    background-position-x: -130%;
  }
}
@keyframes bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2.5%);
  }
}
@keyframes prism {
  from {
    filter: drop-shadow(0 3px 2px rgba(0, 0, 0, 0.45)) hue-rotate(0deg);
  }
  to {
    filter: drop-shadow(0 3px 2px rgba(0, 0, 0, 0.45)) hue-rotate(40deg);
  }
}
@keyframes twinkle {
  0%,
  100% {
    opacity: 0;
    transform: scale(0.4);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spin,
  .rays,
  .fx,
  .fx2,
  .orbit,
  .sparks,
  .halo,
  .face::after,
  .face > svg,
  .twinkle {
    animation: none;
  }
}
</style>
