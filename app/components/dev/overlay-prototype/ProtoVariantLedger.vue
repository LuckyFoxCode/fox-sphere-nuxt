<script setup lang="ts">
// Variant C: RPG-хроника (JRPG / Fantasy Ledger).
// Embraces the channel's heroes, tower, raid bosses, and roulette as one unified world.
// Midnight ink-slate surfaces, antique brass 1px hairline frames, corner diamond ornaments,
// warm parchment typography, and ruby/emerald/gold status accents.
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
</script>

<template>
  <div class="proto-ledger relative size-full text-[#f4ead5]">
    <!-- Top-right: Ornate RPG Status Crest Bar -->
    <header class="absolute top-5 right-5 z-20 flex items-center gap-8">
      <!-- Timer & Boss compact ledger plaque -->
      <div class="ledger-panel flex h-11 items-center gap-3.5 px-4">
        <div class="flex items-center gap-2">
          <span class="size-1.5 rotate-45 bg-[#7cc4fa]" />
          <span class="text-xs font-medium text-[#c9bc9f]">{{ PROTO_STREAM.timerTitle }}</span>
          <span class="text-sm font-bold tracking-wider tabular-nums text-[#f4ead5]">{{ PROTO_STREAM.timerDigits.join('') }}</span>
        </div>
        <span class="h-4 w-px bg-[#c8a15a]/30" />
        <div class="flex items-center gap-1.5">
          <IconSword class="size-3.5 text-[#e87a7a]" />
          <span class="text-sm font-bold tabular-nums text-[#f4c0c0]">{{ PROTO_STREAM.bossCountdown }}</span>
        </div>
        <span class="h-4 w-px bg-[#c8a15a]/30" />
        <div class="flex items-center gap-1.5">
          <IconLotteryWheel class="size-4 text-[#e0b86b]" />
          <span class="text-sm font-bold tabular-nums text-[#f2d699]">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
        </div>
      </div>

      <!-- Level Medallion breaking slightly out of tapered XP bar -->
      <div class="relative flex items-center">
        <div class="ledger-panel flex h-11 w-64 items-center gap-3 pr-4 pl-10">
          <div class="flex w-full flex-col gap-1">
            <div class="flex items-baseline justify-between text-[11px] leading-none">
              <span class="font-display tracking-wider text-[#e0b86b] uppercase">Rank XLII</span>
              <span class="font-semibold tabular-nums text-[#d8cbb0]">{{ PROTO_STREAM.newXp }} / {{ PROTO_STREAM.maxXp }}</span>
            </div>
            <div class="relative h-2 w-full overflow-hidden rounded-full border border-[#c8a15a]/50 bg-[#0d1018]">
              <div class="h-full bg-linear-to-r from-[#8f6a2e] via-[#d9b262] to-[#f4dfab]" :style="{ width: `${PROTO_STREAM.percent}%` }" />
            </div>
          </div>
        </div>
        <div class="absolute -left-5 flex size-14 items-center justify-center rounded-full border border-[#c8a15a] bg-[#131722] shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
          <LevelBadge :level="PROTO_STREAM.level" :size="48" />
        </div>
      </div>
    </header>

    <!-- Top-left: Miniature Chronicle Music Plaque -->
    <div class="ledger-panel absolute top-5 left-5 z-10 flex w-88 items-center gap-3.5 px-3.5 py-3">
      <div class="relative size-13 shrink-0 overflow-hidden rounded border border-[#c8a15a]/60">
        <ProtoAlbumArt tone="midnight" />
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between gap-2">
          <span class="font-display truncate text-[14px] font-semibold tracking-wide text-[#f2d699]">
            {{ PROTO_MUSIC.title }}
          </span>
          <span class="shrink-0 text-[10px] font-semibold tabular-nums text-[#c9bc9f]">
            {{ PROTO_MUSIC.elapsed }}
          </span>
        </div>
        <div class="truncate text-xs text-[#c9bc9f]">{{ PROTO_MUSIC.artist }} · {{ PROTO_MUSIC.source }}</div>
        <div class="mt-2 flex items-center gap-2">
          <span class="size-1.5 rotate-45 bg-[#d9b262]" />
          <div class="h-px flex-1 bg-[#c8a15a]/30">
            <div class="h-[2px] -translate-y-[0.5px] bg-[#e0b86b]" :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }" />
          </div>
          <span class="size-1.5 rotate-45 bg-[#c8a15a]/45" />
        </div>
      </div>
    </div>

    <!-- Left side: Dark-Vellum Scroll Chat Log -->
    <aside class="ledger-panel absolute bottom-36 left-5 flex w-96 flex-col px-4 py-3">
      <div class="mb-2 flex items-center justify-center gap-3">
        <span class="h-px flex-1 bg-[#c8a15a]/35" />
        <span class="font-display text-xs font-semibold tracking-[0.22em] text-[#e0b86b] uppercase">Chronicle</span>
        <span class="h-px flex-1 bg-[#c8a15a]/35" />
      </div>

      <ul class="flex flex-col divide-y divide-[#c8a15a]/16">
        <li
          v-for="msg in PROTO_CHAT_MESSAGES"
          :key="msg.id"
          class="flex flex-col gap-1 py-2.5"
          :class="msg.isHighlight ? '-mx-2 rounded bg-[#c8a15a]/12 px-2 ring-1 ring-[#c8a15a]/40' : ''"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5">
              <component :is="getMedal(msg.level, msg.isBroadcaster, msg.isBot)" class="size-5 shrink-0" />
              <span class="truncate text-[13.5px] font-bold" :style="{ color: msg.color }">{{ msg.displayName }}</span>
              <span
                class="rounded px-1.5 py-0.5 text-[9px] leading-none font-bold tracking-[0.12em] uppercase"
                :style="{ color: ROLE_META[msg.role].color, background: ROLE_META[msg.role].softBg }"
              >
                {{ ROLE_META[msg.role].label }}
              </span>
            </div>
            <span class="text-[10px] tabular-nums text-[#a6987d]">{{ msg.timestamp }}</span>
          </div>
          <p class="pl-6.5 text-[13.5px] leading-snug text-[#efe5cf]">{{ msg.text }}</p>
        </li>
      </ul>
    </aside>

    <!-- Center-bottom: RPG Herald Banner -->
    <div class="ledger-panel absolute bottom-52 left-1/2 flex w-[470px] -translate-x-1/2 items-center gap-4 px-5 py-4">
      <span class="pointer-events-none absolute top-1.5 left-1.5 size-2 border-t border-l border-[#e0b86b]" />
      <span class="pointer-events-none absolute top-1.5 right-1.5 size-2 border-t border-r border-[#e0b86b]" />
      <span class="pointer-events-none absolute bottom-1.5 left-1.5 size-2 border-b border-l border-[#e0b86b]" />
      <span class="pointer-events-none absolute right-1.5 bottom-1.5 size-2 border-r border-b border-[#e0b86b]" />

      <div class="flex size-13 shrink-0 rotate-45 items-center justify-center border border-[#d9b262] bg-[#1e2235]">
        <div class="-rotate-45 text-[#e8c67d]">
          <IconPaw v-if="alertKind === 'follow'" class="size-6" />
          <IconCrown v-else-if="alertKind === 'sub'" class="size-6" />
          <IconGift v-else-if="alertKind === 'chest'" class="size-6" />
          <IconLightning v-else class="size-6" />
        </div>
      </div>

      <div class="min-w-0 flex-1 pl-1">
        <div class="font-display text-[10px] font-semibold tracking-[0.22em] text-[#e0b86b] uppercase">
          {{ alert.eyebrow }}
        </div>
        <div class="font-display mt-0.5 truncate text-xl font-bold tracking-wide text-[#f7ecd7]">{{ alert.title }}</div>
        <div class="truncate text-xs text-[#c9bc9f]">{{ alert.detail }}</div>
      </div>

      <div v-if="alert.statValue" class="flex shrink-0 flex-col items-center border-l border-[#c8a15a]/25 pl-4">
        <span class="font-display text-3xl leading-none font-bold tabular-nums text-[#f2d699]">{{ alert.statValue }}</span>
        <span class="mt-1 text-[9px] font-semibold tracking-[0.18em] text-[#c9bc9f] uppercase">{{ alert.statUnit }}</span>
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
        class="ledger-panel mb-2 px-3 py-1 text-xs font-medium text-[#f4ead5]"
      >
        {{ hero.message }}
      </div>
      <div class="mb-1 flex flex-col items-center leading-none">
        <span class="text-sm font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" :style="{ color: hero.color }">{{ hero.displayName }}</span>
        <div class="mt-0.5 flex items-center gap-1.5">
          <span class="h-px w-3 bg-[#c8a15a]/70" />
          <span class="font-display text-[10px] font-semibold tracking-[0.16em] text-[#e0b86b] uppercase drop-shadow">{{ getProtoRankTitle(hero.level, hero.isBroadcaster) }}</span>
          <span class="h-px w-3 bg-[#c8a15a]/70" />
        </div>
      </div>
      <div class="size-24 bg-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]" :style="getProtoPortrait(hero.heroId)" />
    </div>
  </div>
</template>

<style scoped>
.proto-ledger {
  font-family: 'Rubik Variable', system-ui, sans-serif;
}
.font-display {
  font-family: 'Cinzel', Georgia, serif;
}
.ledger-panel {
  background: linear-gradient(180deg, rgba(21, 25, 38, 0.9) 0%, rgba(13, 16, 24, 0.93) 100%);
  border: 1px solid rgba(200, 161, 90, 0.52);
  border-radius: 6px;
  box-shadow:
    inset 0 0 0 1px rgba(244, 234, 213, 0.05),
    0 14px 32px rgba(0, 0, 0, 0.6);
}
</style>
