<script setup lang="ts">
// Just Chatting frame prototype in Fox Glass style (throwaway).
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';
import {
  PROTO_CHAT_MESSAGES,
  PROTO_HEROES,
  PROTO_MUSIC,
  PROTO_STREAM,
  ROLE_META,
  getProtoPortrait,
  getProtoRankTitle,
} from '~/components/dev/overlay-prototype/protoData';

const getMedal = (level: number, isBroadcaster?: boolean, isBot?: boolean) => {
  const rank = getRankConfigByLevel(level, isBroadcaster, isBot);
  return RANK_BADGES[Math.min(rank.tier, MAX_ICON_TIER)];
};

const getRankTint = (role: string) => {
  if (role === 'broadcaster') return '#f5c77e';
  if (role === 'sub') return '#d8b4fe';
  if (role === 'vip') return '#f9a8d4';
  if (role === 'bot') return '#bef264';
  return '#e2d9c8';
};
</script>

<template>
  <div class="fox-glass-scene relative size-full overflow-hidden text-zinc-100">
    <ProtoSceneBackdrop mood="starting" />

    <!-- Header bar matching Fox Glass main scene -->
    <header class="absolute top-6 right-10 z-20 flex items-center gap-7">
      <div class="glass-panel flex h-11 items-center rounded-xl px-4 gap-4">
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-rose-400" />
          <span class="text-xs font-semibold tracking-[0.14em] text-zinc-200 uppercase">Just Chatting</span>
        </div>
        <span class="h-4 w-px bg-amber-200/20" />
        <div class="flex items-center gap-2">
          <IconLotteryWheel class="size-4 text-[#e0b265]" />
          <span class="mono-num text-sm font-bold text-[#f7e3bd]">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
        </div>
      </div>

      <div class="relative flex items-center">
        <div class="glass-panel flex h-11 w-56 items-center rounded-xl pr-3.5 pl-10">
          <div class="flex w-full flex-col gap-1.5">
            <div class="flex items-baseline justify-between text-[11px] leading-none">
              <span class="text-zinc-300 tabular-nums">{{ PROTO_STREAM.newXp }} / {{ PROTO_STREAM.maxXp }}</span>
              <span class="mono-num font-bold text-[#f3cf8d]">{{ PROTO_STREAM.percent }}%</span>
            </div>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
              <div class="h-full rounded-full bg-linear-to-r from-[#c89646] to-[#fae4b4]" :style="{ width: `${PROTO_STREAM.percent}%` }" />
            </div>
          </div>
        </div>
        <div class="medallion-ring absolute -left-5 flex size-14 items-center justify-center rounded-full shadow-[0_8px_22px_rgba(0,0,0,0.6)]">
          <LevelBadge :level="PROTO_STREAM.level" :size="48" />
        </div>
      </div>
    </header>

    <!-- Camera frame (16:9 slot) + Music below -->
    <div class="absolute top-24 left-10 flex w-[1320px] flex-col gap-4">
      <div class="cam-frame relative aspect-[16/9] w-full overflow-hidden rounded-2xl">
        <!-- Placeholder representing webcam feed -->
        <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(240,199,117,0.14),transparent_60%),linear-gradient(145deg,#171a24_0%,#0f1118_100%)]" />
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
          <span class="rounded-full border border-amber-200/25 bg-black/40 px-4 py-1 text-xs font-semibold tracking-[0.2em] text-[#f0c775] uppercase">
            Камера 16:9 (слот для OBS)
          </span>
          <span class="text-sm text-zinc-400">Тонкая латунная рамка Fox Glass + мягкая тень</span>
        </div>
      </div>

      <!-- Compact bar under cam: Music + quick chat tip -->
      <div class="flex items-center justify-between">
        <div class="glass-panel relative flex w-96 items-center gap-3 overflow-hidden rounded-xl p-2">
          <div class="size-11 shrink-0 overflow-hidden rounded-lg ring-1 ring-amber-200/20">
            <ProtoAlbumArt tone="warm" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-semibold text-white">{{ PROTO_MUSIC.title }}</div>
            <div class="truncate text-xs text-zinc-400">{{ PROTO_MUSIC.artist }} · {{ PROTO_MUSIC.source }}</div>
          </div>
          <span class="mono-num shrink-0 pr-1 text-xs text-zinc-300">{{ PROTO_MUSIC.elapsed }}</span>
          <div class="absolute right-0 bottom-0 left-0 h-[2px] bg-white/10">
            <div class="h-full bg-[#f0c775]" :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }" />
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <div
            v-for="hero in PROTO_HEROES"
            :key="hero.id"
            class="glass-panel flex items-center gap-2 rounded-full py-1 pr-3 pl-1"
          >
            <div class="size-8 overflow-hidden rounded-full bg-zinc-950/60">
              <div class="size-full bg-contain" :style="getProtoPortrait(hero.heroId)" />
            </div>
            <span class="text-xs font-bold" :style="{ color: hero.color }">{{ hero.displayName }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Tall Fox Glass chat docked right -->
    <aside class="absolute top-24 right-10 bottom-20 flex w-[460px] flex-col gap-2">
      <div class="mb-1 flex items-center justify-between px-1">
        <span class="text-[11px] font-semibold tracking-[0.2em] text-zinc-300/80 uppercase">Live Chat</span>
        <span class="mono-num text-[11px] text-zinc-500">full height</span>
      </div>
      <div
        v-for="msg in PROTO_CHAT_MESSAGES"
        :key="msg.id"
        class="chat-row flex items-start gap-2.5 rounded-2xl px-3.5 py-3"
        :class="msg.isHighlight ? 'glass-panel ring-1 ring-amber-200/40' : ''"
      >
        <component :is="getMedal(msg.level, msg.isBroadcaster, msg.isBot)" class="mt-0.5 size-8 shrink-0" />
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-x-1.5 leading-none">
            <span class="text-[15px] font-bold" :style="{ color: msg.color }">{{ msg.displayName }}</span>
            <span class="text-[10px] font-semibold tracking-[0.12em] uppercase opacity-90" :style="{ color: getRankTint(msg.role) }">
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
          <p class="mt-1.5 text-[15px] leading-snug text-zinc-100/95">{{ msg.text }}</p>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.fox-glass-scene {
  font-family: 'Plus Jakarta Sans', 'Rubik Variable', system-ui, sans-serif;
}
.mono-num {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
}
.glass-panel {
  background: rgba(15, 18, 26, 0.8);
  border: 1px solid rgba(235, 204, 148, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 245, 224, 0.09),
    0 16px 38px rgba(0, 0, 0, 0.45);
}
.chat-row {
  background: rgba(15, 18, 26, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.07);
}
.cam-frame {
  border: 1.5px solid rgba(235, 204, 148, 0.42);
  box-shadow:
    inset 0 0 0 1px rgba(255, 245, 224, 0.06),
    0 24px 60px rgba(0, 0, 0, 0.6);
}
.medallion-ring {
  background: rgba(14, 16, 23, 0.94);
  border: 1.5px solid rgba(226, 186, 114, 0.72);
}
</style>
