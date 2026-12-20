<script setup lang="ts">
// Variant A: Obsidian Glass / Esports Broadcast Studio.
// Ultra-sleek dark translucent glass, sharp 1px specular rim, unified telemetry header ribbon,
// high-density borderless chat dock, compact horizontal ticker player, lower-third broadcast alert.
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
  <div class="proto-broadcast relative size-full text-zinc-100">
    <!-- Top-right: Unified Broadcast Telemetry Ribbon -->
    <header class="glass-surface absolute top-5 right-5 z-20 flex h-12 items-center rounded-xl px-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
      <!-- Timer segment -->
      <div class="flex items-center gap-2 px-3">
        <span class="size-2 rounded-full bg-[#38bdf8]" />
        <span class="text-xs font-medium text-zinc-400">{{ PROTO_STREAM.timerTitle }}</span>
        <span class="mono-num text-sm font-semibold text-white">{{ PROTO_STREAM.timerDigits.join('') }}</span>
      </div>

      <span class="h-5 w-px bg-white/10" />

      <!-- Raid boss segment -->
      <div class="flex items-center gap-1.5 px-3">
        <IconSword class="size-3.5 text-[#fb7185]" />
        <span class="text-xs font-medium text-zinc-400">Босс</span>
        <span class="mono-num text-sm font-semibold text-zinc-100">{{ PROTO_STREAM.bossCountdown }}</span>
      </div>

      <span class="h-5 w-px bg-white/10" />

      <!-- Boost segment -->
      <div class="flex items-center gap-1.5 px-3">
        <IconLightning class="size-3.5 text-[#ff8a3d]" />
        <span class="mono-num text-sm font-bold text-[#ff9f60]">×{{ PROTO_STREAM.boostMultiplier }}</span>
        <span class="mono-num text-xs text-zinc-400">{{ PROTO_STREAM.boostTime }}</span>
      </div>

      <span class="h-5 w-px bg-white/10" />

      <!-- Bank segment -->
      <div class="flex items-center gap-2 px-3">
        <IconLotteryWheel class="size-4 text-[#ff7a2f]" />
        <span class="mono-num text-sm font-bold text-white">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
        <span class="rounded bg-white/8 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-300">!spin</span>
      </div>

      <span class="h-5 w-px bg-white/10" />

      <!-- Stream Level & Razor XP bar -->
      <div class="flex items-center gap-2.5 pl-3 pr-2.5">
        <div class="flex size-7 items-center justify-center rounded-lg bg-[#ff7a2f] text-xs font-bold text-zinc-950 tabular-nums">
          {{ PROTO_STREAM.level }}
        </div>
        <div class="flex w-36 flex-col gap-1">
          <div class="flex items-baseline justify-between text-[11px] leading-none">
            <span class="font-medium text-zinc-400 tabular-nums">{{ PROTO_STREAM.newXp }} / {{ PROTO_STREAM.maxXp }}</span>
            <span class="mono-num font-bold text-[#ff9f60]">{{ PROTO_STREAM.percent }}%</span>
          </div>
          <div class="h-1 w-full overflow-hidden rounded-full bg-white/12">
            <div class="h-full rounded-full bg-[#ff7a2f]" :style="{ width: `${PROTO_STREAM.percent}%` }" />
          </div>
        </div>
      </div>
    </header>

    <!-- Top-left: Compact Horizontal Broadcast Music Bar -->
    <div class="glass-surface absolute top-5 left-5 z-10 flex w-92 items-center gap-3 overflow-hidden rounded-xl p-2 shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
      <div class="relative size-12 shrink-0 overflow-hidden rounded-lg">
        <ProtoAlbumArt tone="warm" />
      </div>
      <div class="min-w-0 flex-1 pr-1">
        <div class="flex items-center justify-between gap-2">
          <span class="truncate text-[13px] font-semibold tracking-tight text-white">{{ PROTO_MUSIC.title }}</span>
          <span class="shrink-0 rounded bg-[#ff7a2f]/18 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#ff9f60] uppercase">
            Live
          </span>
        </div>
        <div class="mt-0.5 flex items-center justify-between text-[11px] text-zinc-400">
          <span class="truncate">{{ PROTO_MUSIC.artist }} · {{ PROTO_MUSIC.source }}</span>
          <span class="mono-num ml-2 shrink-0 text-zinc-300">{{ PROTO_MUSIC.elapsed }}</span>
        </div>
      </div>
      <!-- Razor bottom edge progress thread -->
      <div class="absolute right-0 bottom-0 left-0 h-[2px] bg-white/10">
        <div class="h-full bg-[#ff7a2f]" :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }" />
      </div>
    </div>

    <!-- Left side: Sleek High-Density Obsidian Chat Dock -->
    <aside class="glass-surface absolute bottom-36 left-5 flex w-96 flex-col overflow-hidden rounded-2xl shadow-[0_18px_40px_rgba(0,0,0,0.58)]">
      <div class="flex items-center justify-between border-b border-white/8 px-4 py-2.5">
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-[#ff7a2f]" />
          <span class="text-xs font-semibold tracking-[0.14em] text-zinc-200 uppercase">Chat</span>
        </div>
        <span class="mono-num text-[11px] text-zinc-400">{{ PROTO_CHAT_MESSAGES.length }} msg</span>
      </div>
      <ul class="flex flex-col divide-y divide-white/6 px-3 py-1.5">
        <li
          v-for="msg in PROTO_CHAT_MESSAGES"
          :key="msg.id"
          class="flex flex-col gap-1 rounded-lg px-2 py-2.5"
          :class="msg.isHighlight ? 'bg-[#ff7a2f]/12 ring-1 ring-[#ff7a2f]/40' : ''"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5">
              <span
                class="rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase"
                :style="{ color: ROLE_META[msg.role].color, background: ROLE_META[msg.role].softBg }"
              >
                {{ ROLE_META[msg.role].label }}
              </span>
              <span class="truncate text-[13px] font-semibold" :style="{ color: msg.color }">{{ msg.displayName }}</span>
            </div>
            <span class="mono-num shrink-0 text-[10px] text-zinc-500">{{ msg.timestamp }}</span>
          </div>
          <p class="text-[13.5px] leading-snug text-zinc-100/95">{{ msg.text }}</p>
        </li>
      </ul>
    </aside>

    <!-- Center-bottom: Lower-Third Broadcast Alert Banner -->
    <div class="glass-surface absolute bottom-52 left-1/2 flex w-[480px] -translate-x-1/2 items-center gap-4 overflow-hidden rounded-2xl px-4 py-3.5 shadow-[0_22px_50px_rgba(0,0,0,0.65)]">
      <div
        class="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/15"
        :style="{ background: `color-mix(in srgb, ${alert.accentHex} 18%, transparent)`, color: alert.accentHex }"
      >
        <IconPaw v-if="alertKind === 'follow'" class="size-6" />
        <IconCrown v-else-if="alertKind === 'sub'" class="size-6" />
        <IconGift v-else-if="alertKind === 'chest'" class="size-6" />
        <IconLightning v-else class="size-6" />
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-bold tracking-[0.16em] uppercase" :style="{ color: alert.accentHex }">
            {{ alert.eyebrow }}
          </span>
          <span
            v-for="chip in alert.chips"
            :key="chip"
            class="rounded bg-white/8 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300"
          >
            {{ chip }}
          </span>
        </div>
        <div class="mt-0.5 truncate text-xl font-bold tracking-tight text-white">{{ alert.title }}</div>
        <div class="truncate text-xs text-zinc-400">{{ alert.detail }}</div>
      </div>

      <div
        v-if="alert.statValue"
        class="flex shrink-0 flex-col items-end border-l border-white/10 pl-4"
      >
        <span class="mono-num text-3xl leading-none font-bold text-white">{{ alert.statValue }}</span>
        <span class="mt-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">{{ alert.statUnit }}</span>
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
        class="glass-surface mb-2 rounded-xl px-3 py-1.5 text-xs font-medium text-white shadow-lg"
      >
        {{ hero.message }}
      </div>
      <div class="glass-surface mb-1 flex items-center gap-1.5 rounded-full px-2.5 py-1 shadow-lg">
        <span class="size-1.5 rounded-full" :style="{ background: ROLE_META[hero.role].color }" />
        <span class="text-xs font-semibold" :style="{ color: hero.color }">{{ hero.displayName }}</span>
        <span class="text-[10px] font-medium text-zinc-400">{{ getProtoRankTitle(hero.level, hero.isBroadcaster) }}</span>
      </div>
      <div class="size-24 bg-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]" :style="getProtoPortrait(hero.heroId)" />
    </div>
  </div>
</template>

<style scoped>
.proto-broadcast {
  font-family: 'Space Grotesk', 'Rubik Variable', system-ui, sans-serif;
}
.mono-num {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
}
.glass-surface {
  background: rgba(14, 16, 22, 0.72);
  backdrop-filter: blur(18px) saturate(140%);
  border: 1px solid rgba(255, 255, 255, 0.11);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 14px 36px rgba(0, 0, 0, 0.5);
}
</style>
