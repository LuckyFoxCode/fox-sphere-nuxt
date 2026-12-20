<script setup lang="ts">
// Variant B: Neo-Arcade / Hard-Edge (Valorant / Persona / Zine).
// Flat, zero blur, bold ink borders, hard offset drop shadows, chamfered corners,
// punchy tangerine + acid-teal + warm cream palette that pops over chaotic gameplay.
import {
  PROTO_ALERTS,
  PROTO_CHAT_MESSAGES,
  PROTO_HEROES,
  PROTO_MUSIC,
  PROTO_STREAM,
  ROLE_META,
  type ProtoAlertKind,
  getProtoPortrait,
  getProtoRankTitle,
} from './protoData';

const props = defineProps<{ alertKind: ProtoAlertKind }>();
const alert = computed(() => PROTO_ALERTS[props.alertKind]);
</script>

<template>
  <div class="proto-arcade relative size-full text-[#fff5e4]">
    <!-- Top-right: Angled interlocking HUD badges -->
    <header class="absolute top-5 right-5 z-20 flex items-stretch gap-2.5">
      <!-- Timer badge -->
      <div class="arcade-block flex items-center gap-2 bg-[#12101a] px-3.5 py-2">
        <span class="size-2.5 bg-[#38bdf8]" />
        <span class="text-[11px] font-bold tracking-[0.12em] text-[#a5b4fc] uppercase">{{ PROTO_STREAM.timerTitle }}</span>
        <span class="text-xl leading-none font-extrabold tracking-tight tabular-nums text-[#fff5e4]">{{ PROTO_STREAM.timerDigits.join('') }}</span>
      </div>

      <!-- Raid boss badge -->
      <div class="arcade-block flex items-center gap-1.5 bg-[#ff3b5c] px-3.5 py-2 text-[#12101a]">
        <IconSword class="size-4" />
        <span class="text-xs font-black tracking-wider uppercase">BOSS</span>
        <span class="text-lg leading-none font-black tabular-nums">{{ PROTO_STREAM.bossCountdown }}</span>
      </div>

      <!-- Bank badge -->
      <div class="arcade-block flex items-center gap-2 bg-[#fff5e4] px-3.5 py-2 text-[#12101a]">
        <IconLotteryWheel class="size-5 text-[#ff5c28]" />
        <span class="text-xl leading-none font-black tabular-nums">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
        <span class="bg-[#12101a] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-[#19e6b4] uppercase">!SPIN</span>
      </div>

      <!-- XP block -->
      <div class="arcade-block flex w-68 items-center gap-3 bg-[#12101a] px-3.5 py-2">
        <div class="flex h-9 min-w-10 items-center justify-center bg-[#ff5c28] px-2 text-lg font-black text-[#12101a] tabular-nums">
          {{ PROTO_STREAM.level }}
        </div>
        <div class="flex flex-1 flex-col gap-1">
          <div class="flex items-baseline justify-between text-[11px] font-black tracking-wider uppercase">
            <span class="text-[#19e6b4]">LV.{{ PROTO_STREAM.level }} · ×{{ PROTO_STREAM.boostMultiplier }}</span>
            <span class="text-[#fff5e4] tabular-nums">{{ PROTO_STREAM.percent }}%</span>
          </div>
          <div class="grid h-3 grid-cols-10 gap-0.5 bg-[#262235] p-0.5">
            <span
              v-for="i in 10"
              :key="i"
              class="h-full"
              :class="i <= 7 ? 'bg-[#ff5c28]' : i === 8 ? 'bg-[#19e6b4]' : 'bg-transparent'"
            />
          </div>
        </div>
      </div>
    </header>

    <!-- Top-left: Cassette / Deck Slab Player -->
    <div class="arcade-block absolute top-5 left-5 z-10 w-88 overflow-hidden bg-[#12101a]">
      <div class="flex items-center justify-between border-b-2 border-[#12101a] bg-[#ff5c28] px-3 py-1 text-[#12101a]">
        <span class="text-[11px] font-black tracking-[0.18em] uppercase">NOW SPINNING</span>
        <span class="bg-[#12101a] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-[#fff5e4] uppercase">
          REQ
        </span>
      </div>
      <div class="flex items-center gap-3 p-3">
        <div class="size-14 shrink-0 overflow-hidden border-2 border-[#fff5e4]">
          <ProtoAlbumArt tone="arcade" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate text-lg leading-tight font-black tracking-tight uppercase">{{ PROTO_MUSIC.title }}</div>
          <div class="truncate text-xs font-bold text-[#19e6b4]">{{ PROTO_MUSIC.artist }}</div>
          <div class="mt-2 flex items-center gap-2">
            <div class="h-2 flex-1 bg-[#262235]">
              <div class="h-full bg-[#19e6b4]" :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }" />
            </div>
            <span class="text-[11px] font-black tabular-nums text-[#fff5e4]">{{ PROTO_MUSIC.elapsed }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Left: Punchy Zine Chat Strip -->
    <aside class="absolute bottom-36 left-5 flex w-96 flex-col gap-2.5">
      <div class="inline-flex w-fit items-center gap-2 border-2 border-[#12101a] bg-[#19e6b4] px-3 py-1 text-[#12101a] shadow-[4px_4px_0_#12101a]">
        <span class="size-2 bg-[#12101a]" />
        <span class="text-xs font-black tracking-[0.18em] uppercase">LIVE CHAT</span>
      </div>

      <ul class="flex flex-col gap-2">
        <li
          v-for="msg in PROTO_CHAT_MESSAGES"
          :key="msg.id"
          class="border-2 border-[#12101a] p-2.5 shadow-[4px_4px_0_#12101a]"
          :class="msg.isHighlight ? 'bg-[#ffde59] text-[#12101a]' : 'bg-[#12101a] text-[#fff5e4]'"
        >
          <div class="mb-1 flex items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5">
              <span
                class="border border-[#12101a] px-1.5 py-0.5 text-[10px] leading-none font-black tracking-wider uppercase"
                :style="{ background: ROLE_META[msg.role].color, color: '#12101a' }"
              >
                {{ ROLE_META[msg.role].label }}
              </span>
              <span
                class="truncate text-sm font-black uppercase"
                :style="{ color: msg.isHighlight ? '#12101a' : msg.color }"
              >
                {{ msg.displayName }}
              </span>
            </div>
            <span class="text-[10px] font-bold tabular-nums opacity-60">{{ msg.timestamp }}</span>
          </div>
          <p class="text-[13.5px] leading-snug font-semibold">{{ msg.text }}</p>
        </li>
      </ul>
    </aside>

    <!-- Center-bottom: Slanted Impact Alert Stamp -->
    <div class="absolute bottom-52 left-1/2 -translate-x-1/2">
      <div class="relative -rotate-1 border-3 border-[#12101a] bg-[#fff5e4] px-5 py-3.5 text-[#12101a] shadow-[8px_8px_0_#ff5c28]">
        <div class="absolute -top-3.5 left-4 border-2 border-[#12101a] bg-[#19e6b4] px-2.5 py-0.5 text-[11px] font-black tracking-[0.18em] text-[#12101a] uppercase">
          {{ alert.eyebrow }}
        </div>
        <div class="flex items-center gap-4 pt-1">
          <div class="flex size-12 shrink-0 items-center justify-center border-2 border-[#12101a] bg-[#ff5c28] text-[#12101a]">
            <IconPaw v-if="alertKind === 'follow'" class="size-7" />
            <IconCrown v-else-if="alertKind === 'sub'" class="size-7" />
            <IconGift v-else-if="alertKind === 'chest'" class="size-7" />
            <IconLightning v-else class="size-7" />
          </div>
          <div class="min-w-0">
            <div class="text-2xl leading-none font-black tracking-tight uppercase">{{ alert.title }}</div>
            <div class="mt-1 text-xs font-bold text-[#12101a]/70 uppercase">{{ alert.detail }}</div>
          </div>
          <div
            v-if="alert.statValue"
            class="ml-2 border-2 border-[#12101a] bg-[#12101a] px-3 py-1.5 text-center text-[#19e6b4]"
          >
            <div class="text-2xl leading-none font-black tabular-nums">{{ alert.statValue }}</div>
            <div class="text-[9px] font-bold tracking-widest text-[#fff5e4] uppercase">{{ alert.statUnit }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Heroes walking along bottom lane -->
    <div
      v-for="hero in PROTO_HEROES"
      :key="hero.id"
      class="absolute bottom-14 flex flex-col items-center"
      :style="{ left: `${hero.leftPx}px`, transform: 'translateX(-50%)' }"
    >
      <div
        v-if="hero.message"
        class="mb-2 border-2 border-[#12101a] bg-[#19e6b4] px-2.5 py-1 text-xs font-black text-[#12101a] shadow-[3px_3px_0_#12101a]"
      >
        {{ hero.message }}
      </div>
      <div class="mb-1 border-2 border-[#12101a] bg-[#12101a] px-2.5 py-0.5 text-center leading-none shadow-[3px_3px_0_#ff5c28]">
        <div class="text-xs font-black tracking-wide uppercase" :style="{ color: hero.color }">{{ hero.displayName }}</div>
        <div class="mt-0.5 text-[9px] font-bold tracking-[0.14em] text-[#fff5e4]/80 uppercase">{{ getProtoRankTitle(hero.level, hero.isBroadcaster) }}</div>
      </div>
      <div class="size-24 bg-contain" :style="getProtoPortrait(hero.heroId)" />
    </div>
  </div>
</template>

<style scoped>
.proto-arcade {
  font-family: 'Barlow Condensed', 'Rubik Variable', system-ui, sans-serif;
}
.arcade-block {
  border: 2.5px solid #12101a;
  box-shadow: 5px 5px 0 #12101a;
}
</style>
