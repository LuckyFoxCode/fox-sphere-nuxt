<script setup lang="ts">
// Variant F (Hybrid): "Fox Glass" — Obsidian Glass player & surface + Airy Minimal transparent chat
// (keeping unique rank medals & rank titles!) + RPG Chronicle protruding level medallion header.
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';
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

const getMedal = (level: number, isBroadcaster?: boolean, isBot?: boolean) => {
  const rank = getRankConfigByLevel(level, isBroadcaster, isBot);
  return RANK_BADGES[Math.min(rank.tier, MAX_ICON_TIER)];
};

// Keep rank titles subtle and readable over any backdrop (no harsh rainbow text on transparent glass)
const getRankTint = (role: string) => {
  if (role === 'broadcaster') return '#f5c77e';
  if (role === 'sub') return '#d8b4fe';
  if (role === 'vip') return '#f9a8d4';
  if (role === 'bot') return '#bef264';
  return '#e2d9c8';
};
</script>

<template>
  <div class="proto-hybrid relative size-full text-zinc-100">
    <!-- No hard-edged full-screen scrims: each airy chat row carries its own whisper-light frosted glass -->

    <!-- Top-right: Unified Obsidian ribbon + protruding RPG Level Medallion -->
    <header class="absolute top-5 right-5 z-20 flex items-center gap-7">
      <div class="hybrid-glass flex h-11 items-center rounded-xl px-1.5">
        <div class="flex items-center gap-2 px-3">
          <span class="size-1.5 rounded-full bg-sky-300" />
          <span class="text-xs font-medium text-zinc-300/85">{{ PROTO_STREAM.timerTitle }}</span>
          <span class="mono-num text-sm font-semibold text-white">{{ PROTO_STREAM.timerDigits.join('') }}</span>
        </div>

        <span class="h-4 w-px bg-amber-200/18" />

        <div class="flex items-center gap-1.5 px-3">
          <IconSword class="size-3.5 text-rose-300" />
          <span class="mono-num text-sm font-semibold text-rose-100">{{ PROTO_STREAM.bossCountdown }}</span>
        </div>

        <span class="h-4 w-px bg-amber-200/18" />

        <div class="flex items-center gap-1.5 px-3">
          <IconLightning class="size-3.5 text-[#f0be6e]" />
          <span class="mono-num text-sm font-bold text-[#f5d08e]">×{{ PROTO_STREAM.boostMultiplier }}</span>
          <span class="mono-num text-xs text-zinc-400">{{ PROTO_STREAM.boostTime }}</span>
        </div>

        <span class="h-4 w-px bg-amber-200/18" />

        <div class="flex items-center gap-2 px-3">
          <IconLotteryWheel class="size-4 text-[#e0b265]" />
          <span class="mono-num text-sm font-bold text-[#f7e3bd]">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
          <span class="rounded bg-amber-200/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#f3d49b]">!spin</span>
        </div>
      </div>

      <!-- Protruding RPG Medallion + Sleek Obsidian XP bar -->
      <div class="relative flex items-center">
        <div class="hybrid-glass flex h-11 w-56 items-center rounded-xl pr-3.5 pl-10">
          <div class="flex w-full flex-col gap-1.5">
            <div class="flex items-baseline justify-between text-[11px] leading-none">
              <span class="font-medium text-zinc-300/90 tabular-nums">{{ PROTO_STREAM.newXp }} / {{ PROTO_STREAM.maxXp }}</span>
              <span class="mono-num font-bold text-[#f3cf8d]">{{ PROTO_STREAM.percent }}%</span>
            </div>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
              <div
                class="h-full rounded-full bg-linear-to-r from-[#c89646] via-[#f0c775] to-[#fae4b4]"
                :style="{ width: `${PROTO_STREAM.percent}%` }"
              />
            </div>
          </div>
        </div>

        <!-- Circular rank medallion breaking cleanly out to the left -->
        <div class="medallion-ring absolute -left-5 flex size-14 items-center justify-center rounded-full shadow-[0_8px_22px_rgba(0,0,0,0.6)]">
          <LevelBadge :level="PROTO_STREAM.level" :size="48" />
        </div>
      </div>
    </header>

    <!-- Top-left: Compact Horizontal Obsidian Glass Player -->
    <div class="hybrid-glass absolute top-5 left-5 z-10 flex w-92 items-center gap-3 overflow-hidden rounded-xl p-2">
      <div class="relative size-12 shrink-0 overflow-hidden rounded-lg ring-1 ring-amber-200/20">
        <ProtoAlbumArt tone="warm" />
      </div>
      <div class="min-w-0 flex-1 pr-1">
        <div class="flex items-center justify-between gap-2">
          <span class="truncate text-[13.5px] font-semibold tracking-tight text-white">{{ PROTO_MUSIC.title }}</span>
          <span class="shrink-0 rounded bg-amber-200/14 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#f3cf8d] uppercase">
            Req
          </span>
        </div>
        <div class="mt-0.5 flex items-center justify-between text-[11px] text-zinc-300/80">
          <span class="truncate">{{ PROTO_MUSIC.artist }} · {{ PROTO_MUSIC.source }}</span>
          <span class="mono-num ml-2 shrink-0 text-zinc-200">{{ PROTO_MUSIC.elapsed }}</span>
        </div>
      </div>
      <div class="absolute right-0 bottom-0 left-0 h-[2px] bg-white/10">
        <div
          class="h-full bg-linear-to-r from-[#c89646] to-[#f3cf8d]"
          :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }"
        />
      </div>
    </div>

    <!-- Left side: Transparent Airy Chat WITH unique rank medal + title! -->
    <aside class="absolute bottom-36 left-6 flex w-[420px] flex-col">
      <ul class="flex flex-col gap-2">
        <li
          v-for="msg in PROTO_CHAT_MESSAGES"
          :key="msg.id"
          class="chat-row flex items-start gap-2.5 rounded-2xl px-3 py-2"
          :class="msg.isHighlight ? 'hybrid-glass ring-1 ring-amber-200/45' : 'airy-chat-row'"
        >
          <!-- Unique rank medal floats crisply without a heavy card box -->
          <component
            :is="getMedal(msg.level, msg.isBroadcaster, msg.isBot)"
            class="mt-0.5 size-8 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
          />

          <div class="min-w-0 flex-1">
            <div class="text-shadow flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-none">
              <span class="text-[14.5px] font-bold" :style="{ color: msg.color }">
                {{ msg.displayName }}
              </span>
              <span
                class="text-[10px] font-semibold tracking-[0.12em] uppercase opacity-90"
                :style="{ color: getRankTint(msg.role) }"
              >
                {{ getProtoRankTitle(msg.level, msg.isBroadcaster, msg.isBot) }}
              </span>
              <span
                v-if="msg.role !== 'viewer'"
                class="rounded px-1 py-0.5 text-[9px] font-bold tracking-wider uppercase"
                :style="{ color: ROLE_META[msg.role].color, background: ROLE_META[msg.role].softBg }"
              >
                {{ ROLE_META[msg.role].label }}
              </span>
            </div>
            <p class="text-shadow mt-1 text-[14.5px] leading-snug font-medium text-white/95">
              {{ msg.text }}
            </p>
          </div>
        </li>
      </ul>
    </aside>

    <!-- Center-bottom: Refined Glass Alert with subtle brass diamond emblem -->
    <div class="hybrid-glass absolute bottom-52 left-1/2 flex w-[470px] -translate-x-1/2 items-center gap-4 rounded-2xl px-4 py-3.5">
      <div
        class="flex size-12 shrink-0 items-center justify-center rounded-xl border border-amber-200/30"
        :style="{ background: `color-mix(in srgb, ${alert.accentHex} 16%, rgba(15,17,24,0.6))`, color: alert.accentHex }"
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
            class="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200"
          >
            {{ chip }}
          </span>
        </div>
        <div class="mt-0.5 truncate text-xl font-bold tracking-tight text-white">{{ alert.title }}</div>
        <div class="truncate text-xs text-zinc-300/85">{{ alert.detail }}</div>
      </div>

      <div
        v-if="alert.statValue"
        class="flex shrink-0 flex-col items-end border-l border-amber-200/18 pl-4"
      >
        <span class="mono-num text-3xl leading-none font-bold text-[#f7e3bd]">{{ alert.statValue }}</span>
        <span class="mt-1 text-[10px] font-semibold tracking-wider text-zinc-300/80 uppercase">{{ alert.statUnit }}</span>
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
        class="hybrid-glass mb-2 rounded-full px-3 py-1 text-xs font-medium text-white"
      >
        {{ hero.message }}
      </div>
      <div class="mb-1 flex flex-col items-center rounded-full bg-zinc-950/55 px-2.5 py-1 leading-none backdrop-blur-xs">
        <span class="text-xs font-bold" :style="{ color: hero.color }">{{ hero.displayName }}</span>
        <span class="mt-0.5 text-[9.5px] font-semibold tracking-[0.14em] text-[#f0d5a3] uppercase">
          {{ getProtoRankTitle(hero.level, hero.isBroadcaster) }}
        </span>
      </div>
      <div class="size-24 bg-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]" :style="getProtoPortrait(hero.heroId)" />
    </div>
  </div>
</template>

<style scoped>
.proto-hybrid {
  font-family: 'Plus Jakarta Sans', 'Rubik Variable', system-ui, sans-serif;
}
.mono-num {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
}
.text-shadow {
  text-shadow:
    0 1px 2px rgba(0, 0, 0, 0.92),
    0 2px 10px rgba(0, 0, 0, 0.65);
}
.hybrid-glass {
  background: rgba(14, 16, 23, 0.66);
  backdrop-filter: blur(16px) saturate(140%);
  border: 1px solid rgba(235, 204, 148, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 245, 224, 0.1),
    0 12px 30px rgba(0, 0, 0, 0.48);
}
.airy-chat-row {
  background: rgba(14, 16, 23, 0.48);
  backdrop-filter: blur(12px) saturate(130%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
}
.medallion-ring {
  background: rgba(14, 16, 23, 0.92);
  border: 1.5px solid rgba(226, 186, 114, 0.72);
}
</style>
