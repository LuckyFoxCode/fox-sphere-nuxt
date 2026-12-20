<script setup lang="ts">
// Baseline variant: faithful rendering of the current "Oatmeal & Graphite Stickers" style (docs/DESIGN.md).
import type { Component } from 'vue';
import IconCrown from '~/components/icons/IconCrown.vue';
import IconGift from '~/components/icons/IconGift.vue';
import IconLightning from '~/components/icons/IconLightning.vue';
import IconPaw from '~/components/icons/IconPaw.vue';
import { CHAT_ROLE_STYLES } from '~/utils/chat/chatRoles';
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';
import {
  PROTO_ALERTS,
  PROTO_CHAT_MESSAGES,
  PROTO_HEROES,
  PROTO_MUSIC,
  PROTO_STREAM,
  type ProtoAlertKind,
  getProtoPortrait,
  getProtoRankTitle,
} from './protoData';

const props = defineProps<{ alertKind: ProtoAlertKind }>();
const alert = computed(() => PROTO_ALERTS[props.alertKind]);
const filledCells = Math.floor((PROTO_STREAM.percent / 100) * PROTO_STREAM.xpCells);
const xpCellClass = (index: number) => {
  if (index > filledCells) return 'bg-sticker-track';
  return index === filledCells ? 'bg-sticker-mint' : 'bg-sticker-rose';
};

const alertIcon = computed<Component>(() => {
  switch (props.alertKind) {
    case 'follow': return IconPaw;
    case 'sub': return IconCrown;
    case 'chest': return IconGift;
    default: return IconLightning;
  }
});

const getMedal = (level: number, isBroadcaster?: boolean, isBot?: boolean) => {
  const rank = getRankConfigByLevel(level, isBroadcaster, isBot);
  return RANK_BADGES[Math.min(rank.tier, MAX_ICON_TIER)];
};
</script>

<template>
  <div class="relative size-full font-quicksand text-sticker-ink">
    <!-- Header (current full mode: row of oatmeal-bordered graphite stickers) -->
    <header class="absolute top-3 right-3 z-20 flex items-center gap-x-2">
      <!-- Timer -->
      <StickerFrame class="h-14 gap-x-2.5 px-3 py-1">
        <span class="max-w-40 truncate text-sm font-bold">{{ PROTO_STREAM.timerTitle }}</span>
        <div class="flex items-center gap-x-1">
          <template v-for="(char, idx) in PROTO_STREAM.timerDigits" :key="idx">
            <span v-if="char === ':'" class="text-2xl font-bold text-sticker-ink/55">:</span>
            <FlipDigit v-else :char="char" color="blue" small />
          </template>
        </div>
      </StickerFrame>

      <!-- Raid Boss countdown -->
      <StickerFrame class="h-14 gap-x-2 py-1 pr-3 pl-2">
        <span class="flex size-7 items-center justify-center rounded-lg bg-paper-red">
          <IconSword class="size-4 text-sticker-body" />
        </span>
        <span class="text-sm font-bold">Босс</span>
        <span class="w-12 text-right text-sm font-bold text-sticker-muted tabular-nums">{{ PROTO_STREAM.bossCountdown }}</span>
      </StickerFrame>

      <!-- Boost -->
      <StickerFrame class="h-14 gap-x-2 py-1 pr-3 pl-2">
        <span class="flex size-7 items-center justify-center rounded-lg bg-paper-purple">
          <IconLightning class="size-4 text-sticker-body" />
        </span>
        <span class="text-base font-bold tabular-nums">×{{ PROTO_STREAM.boostMultiplier }}</span>
        <span class="w-12 text-right text-base font-bold text-sticker-muted tabular-nums">{{ PROTO_STREAM.boostTime }}</span>
      </StickerFrame>

      <!-- Roulette Bank -->
      <StickerFrame class="h-14 gap-x-2.5 px-2.5 py-1">
        <IconLotteryWheel class="size-6.5 text-sticker-rose" />
        <span class="text-lg font-bold tabular-nums">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
        <span class="rounded-lg border border-sticker-edge/30 bg-sticker-track px-2 py-0.5 text-xs font-bold text-sticker-edge">!spin</span>
      </StickerFrame>

      <!-- Stream XP -->
      <StickerFrame class="h-14 w-80 gap-x-2.5 py-1 pr-3 pl-2">
        <LevelBadge :level="PROTO_STREAM.level" :size="44" />
        <div class="flex flex-1 flex-col gap-y-1.5 pr-1">
          <div class="flex items-baseline justify-between text-xs font-semibold">
            <span class="text-sticker-muted tabular-nums">{{ PROTO_STREAM.newXp.toLocaleString('en-US') }} / {{ PROTO_STREAM.maxXp.toLocaleString('en-US') }} XP</span>
            <span class="text-sm font-bold text-sticker-mint tabular-nums">{{ PROTO_STREAM.percent }}%</span>
          </div>
          <div class="flex h-2.5 w-full items-center gap-0.5">
            <div v-for="i in PROTO_STREAM.xpCells" :key="i" class="h-full flex-1 rounded-xs" :class="xpCellClass(i)" />
          </div>
        </div>
      </StickerFrame>
    </header>

    <!-- Music widget (current folder-tab Fox Radio) -->
    <div class="absolute top-3 left-3 z-10 w-88">
      <div class="relative flex items-end pr-3 pl-0.5">
        <div class="relative z-10 flex items-center gap-2 rounded-t-2xl border-2 border-b-0 border-sticker-edge bg-sticker-body px-3.5 pt-2 pb-1.5">
          <span class="flex size-5 items-center justify-center rounded-full bg-sticker-edge text-sticker-body">
            <svg viewBox="0 0 20 20" fill="none" class="size-3.5"><path d="M8 14.5V5.5L15.5 4V13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /><circle cx="6.2" cy="14.7" r="2.1" fill="currentColor" /><circle cx="13.7" cy="13.2" r="2.1" fill="currentColor" /></svg>
          </span>
          <span class="text-sm font-bold">Fox Radio</span>
        </div>
        <div class="-ml-2 rounded-t-xl border-2 border-b-0 border-sticker-edge bg-paper-purple px-3.5 pt-1.5 pb-1 text-xs font-bold tracking-wider text-sticker-body">
          REQUEST
        </div>
      </div>
      <div class="rounded-2xl rounded-tl-none border-2 border-sticker-edge bg-sticker-body px-3 pt-2.5 pb-3 shadow-[0_10px_24px_rgba(0,0,0,0.45)]">
        <div class="flex items-center gap-3 rounded-xl border border-sticker-edge/25 bg-sticker-well p-2">
          <div class="size-15 shrink-0 overflow-hidden rounded-lg border border-sticker-edge/20">
            <ProtoAlbumArt tone="pastel" />
          </div>
          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="flex items-center gap-1.5">
              <span class="size-1.5 rounded-full bg-sticker-mint" />
              <span class="truncate font-rubik text-[10px] font-bold tracking-[0.14em] text-sticker-mint uppercase">{{ PROTO_MUSIC.source }}</span>
            </div>
            <div class="truncate font-rubik text-[15px] leading-tight font-bold">{{ PROTO_MUSIC.title }}</div>
            <div class="truncate font-rubik text-xs font-medium text-sticker-muted">{{ PROTO_MUSIC.artist }}</div>
          </div>
        </div>
        <div class="mt-2.5 space-y-1">
          <div class="relative h-2.5 w-full overflow-hidden rounded-full bg-sticker-track">
            <div class="relative h-full bg-sticker-rose" :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }">
              <span class="absolute top-0 right-0 h-full w-2 bg-sticker-mint" />
            </div>
            <div class="pointer-events-none absolute inset-0 grid grid-cols-40">
              <span v-for="i in 40" :key="i" class="border-r-2 border-sticker-body last:border-r-0" />
            </div>
          </div>
          <div class="flex justify-between text-[11px] font-bold text-sticker-muted tabular-nums">
            <span>{{ PROTO_MUSIC.elapsed }}</span>
            <span class="font-rubik text-[10px] tracking-[0.14em]">QUEUE +{{ PROTO_MUSIC.queueCount }}</span>
            <span>{{ PROTO_MUSIC.duration }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Chat widget (current slate shell + pastel role cards) -->
    <div class="absolute bottom-36 left-3 w-100">
      <div class="flex h-[670px] flex-col gap-y-2 overflow-hidden rounded-2xl border-2 border-slate-600 bg-slate-700/30 pt-3">
        <div class="flex items-center gap-x-2 px-3">
          <span class="size-3.5 rounded-full bg-rose-500 shadow-[0_0_8px_2px_#f43f5e]" />
          <span class="text-xl text-white">Live chat</span>
        </div>
        <ul class="flex flex-1 flex-col justify-end gap-y-3 rounded-lg border-t-2 border-slate-700 bg-slate-800/50 px-2 py-3">
          <li
            v-for="msg in PROTO_CHAT_MESSAGES"
            :key="msg.id"
            class="relative rounded-xl border-2 text-sm"
            :class="CHAT_ROLE_STYLES[msg.role].frame"
          >
            <div class="rounded-lg border-2 bg-linear-to-r pt-8" :class="CHAT_ROLE_STYLES[msg.role].header">
              <div class="absolute top-0 left-0 flex w-full items-center justify-between pr-2">
                <div class="flex items-center">
                  <component :is="getMedal(msg.level, msg.isBroadcaster, msg.isBot)" class="size-8 shrink-0" />
                  <span class="text-xs text-white drop-shadow">{{ getProtoRankTitle(msg.level, msg.isBroadcaster, msg.isBot) }}</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <span v-if="msg.isHighlight" class="rounded-full border border-sticker-edge bg-sticker-edge px-1.5 py-0.5 text-[10px] font-bold text-sticker-body uppercase">Highlight</span>
                  <span class="rounded-lg border px-1.5 py-0.5 text-[10px] font-medium uppercase" :class="CHAT_ROLE_STYLES[msg.role].chip">{{ CHAT_ROLE_STYLES[msg.role].label }}</span>
                </div>
              </div>
              <div
                class="flex flex-col gap-0.5 rounded-lg bg-linear-to-r px-3 py-1.5"
                :class="[CHAT_ROLE_STYLES[msg.role].body, msg.isHighlight && 'shadow-[inset_0_0_0_2px_#facc15]']"
              >
                <span class="text-sm font-semibold" :style="{ color: msg.color }">{{ msg.displayName }}</span>
                <p class="leading-snug font-medium text-bg">{{ msg.text }}</p>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Alert sticker (center-bottom) -->
    <div class="absolute bottom-56 left-1/2 -translate-x-1/2">
      <EventSticker
        :paper="alert.paperClass"
        :icon="alertIcon"
        :label="alert.eyebrow"
        :title="alert.title"
        :detail="alert.detail"
        :stat="alert.statValue ? { value: alert.statValue, unit: alert.statUnit } : undefined"
        :chips="alert.chips"
      />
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
        class="mb-2 rounded-xl border-2 border-[#dccbb2] bg-[#f2dfba] px-2.5 py-1 text-sm font-semibold text-[#2b2630] shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
      >
        {{ hero.message }}
      </div>
      <div
        class="mb-1 flex flex-col items-center rounded-lg border-2 bg-[#2b2630]/95 px-2.5 py-0.5 leading-none shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
        :class="CHAT_ROLE_STYLES[hero.role].frame"
      >
        <span class="text-sm font-bold" :style="{ color: hero.color }">{{ hero.displayName }}</span>
        <span class="text-[11px] font-semibold tracking-wide text-sticker-muted uppercase">{{ getProtoRankTitle(hero.level, hero.isBroadcaster) }}</span>
      </div>
      <div class="size-24 bg-contain" :style="getProtoPortrait(hero.heroId)" />
    </div>
  </div>
</template>
