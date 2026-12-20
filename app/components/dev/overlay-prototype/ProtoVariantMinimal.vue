<script setup lang="ts">
// Variant D: Airy Minimal (Invisible Streamer Overlay).
// Zero heavy boxes: 95% of the screen belongs to gameplay/code.
// Floating bare typography with crisp shadows, frameless chat with soft edge fade,
// tiny frosted music pill, sleek minimal toast alert.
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
  <div class="proto-minimal relative size-full text-white">
    <!-- Subtle top-right & bottom-left readability vignettes (no hard card boxes!) -->
    <div class="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-black/45 to-transparent" />
    <div class="pointer-events-none absolute bottom-0 left-0 h-[560px] w-[520px] bg-radial-[at_bottom_left] from-black/55 via-black/20 to-transparent" />

    <!-- Top-right: Bare Floating Telemetry -->
    <header class="absolute top-6 right-7 z-20 flex items-center gap-6 text-shadow">
      <div class="flex items-center gap-2">
        <span class="size-2 rounded-full bg-sky-300" />
        <span class="text-sm font-medium text-white/75">{{ PROTO_STREAM.timerTitle }}</span>
        <span class="text-sm font-bold tabular-nums">{{ PROTO_STREAM.timerDigits.join('') }}</span>
      </div>

      <div class="flex items-center gap-1.5">
        <IconSword class="size-3.5 text-rose-300" />
        <span class="text-sm font-semibold tabular-nums">{{ PROTO_STREAM.bossCountdown }}</span>
      </div>

      <div class="flex items-center gap-1.5">
        <IconLotteryWheel class="size-4 text-amber-300" />
        <span class="text-sm font-bold tabular-nums">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
      </div>

      <div class="flex items-center gap-3">
        <span class="text-sm font-bold tabular-nums text-white">Lv {{ PROTO_STREAM.level }}</span>
        <div class="h-1 w-28 overflow-hidden rounded-full bg-white/25">
          <div class="h-full rounded-full bg-white" :style="{ width: `${PROTO_STREAM.percent}%` }" />
        </div>
        <span class="text-xs font-semibold tabular-nums text-white/80">{{ PROTO_STREAM.percent }}%</span>
      </div>
    </header>

    <!-- Top-left: Whisper-light Floating Music Pill -->
    <div class="pill-frost absolute top-5 left-6 z-10 flex items-center gap-3 rounded-full py-1.5 pr-4 pl-1.5">
      <div class="size-9 shrink-0 overflow-hidden rounded-full">
        <ProtoAlbumArt tone="warm" />
      </div>
      <div class="flex min-w-0 flex-col leading-tight">
        <span class="max-w-48 truncate text-[13px] font-semibold text-white">{{ PROTO_MUSIC.title }}</span>
        <span class="max-w-48 truncate text-[11px] text-white/65">{{ PROTO_MUSIC.artist }}</span>
      </div>
      <span class="ml-1 text-[11px] font-semibold tabular-nums text-white/75">{{ PROTO_MUSIC.elapsed }}</span>
    </div>

    <!-- Left side: Frameless Flowing Chat (no container box!) -->
    <aside class="absolute bottom-36 left-7 flex w-[410px] flex-col gap-3 text-shadow">
      <ul class="flex flex-col gap-3">
        <li
          v-for="msg in PROTO_CHAT_MESSAGES"
          :key="msg.id"
          class="text-[15px] leading-snug"
          :class="msg.isHighlight ? 'rounded-xl bg-white/14 px-3 py-2 backdrop-blur-sm' : ''"
        >
          <span
            class="mr-1.5 inline-block size-2 rounded-full align-middle"
            :style="{ background: ROLE_META[msg.role].color }"
          />
          <span class="mr-2 font-bold" :style="{ color: msg.color }">{{ msg.displayName }}</span>
          <span class="font-medium text-white/95">{{ msg.text }}</span>
        </li>
      </ul>
    </aside>

    <!-- Center-bottom: Sleek Floating Alert Toast -->
    <div class="pill-frost absolute bottom-52 left-1/2 flex -translate-x-1/2 items-center gap-3.5 rounded-full py-2.5 pr-6 pl-3">
      <div
        class="flex size-10 shrink-0 items-center justify-center rounded-full text-zinc-950"
        :style="{ background: alert.accentHex }"
      >
        <IconPaw v-if="alertKind === 'follow'" class="size-5" />
        <IconCrown v-else-if="alertKind === 'sub'" class="size-5" />
        <IconGift v-else-if="alertKind === 'chest'" class="size-5" />
        <IconLightning v-else class="size-5" />
      </div>
      <div class="flex items-baseline gap-2.5 whitespace-nowrap">
        <span class="text-base font-bold text-white">{{ alert.title }}</span>
        <span class="text-sm text-white/75">{{ alert.detail }}</span>
        <span
          v-if="alert.statValue"
          class="rounded-full bg-white/15 px-2.5 py-0.5 text-sm font-bold tabular-nums text-white"
        >
          {{ alert.statValue }} {{ alert.statUnit }}
        </span>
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
        class="pill-frost mb-2 rounded-full px-3 py-1 text-xs font-medium text-white"
      >
        {{ hero.message }}
      </div>
      <div class="text-shadow mb-0.5 flex items-center gap-1.5 leading-none">
        <span class="size-1.5 rounded-full" :style="{ background: ROLE_META[hero.role].color }" />
        <span class="text-sm font-bold" :style="{ color: hero.color }">{{ hero.displayName }}</span>
        <span class="text-[11px] font-medium text-white/70">{{ getProtoRankTitle(hero.level, hero.isBroadcaster) }}</span>
      </div>
      <div class="size-24 bg-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]" :style="getProtoPortrait(hero.heroId)" />
    </div>
  </div>
</template>

<style scoped>
.proto-minimal {
  font-family: 'Plus Jakarta Sans', 'Rubik Variable', system-ui, sans-serif;
}
.text-shadow {
  text-shadow:
    0 1px 3px rgba(0, 0, 0, 0.85),
    0 2px 12px rgba(0, 0, 0, 0.55);
}
.pill-frost {
  background: rgba(15, 17, 23, 0.52);
  backdrop-filter: blur(14px) saturate(135%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 8px 24px rgba(0, 0, 0, 0.35);
}
</style>
