<script setup lang="ts">
// Starting Soon prototype in Fox Glass style (throwaway).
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

    <!-- Top status strip -->
    <header class="relative z-10 flex items-center justify-between px-12 pt-9">
      <div class="flex items-center gap-3">
        <div class="flex size-10 items-center justify-center rounded-xl border border-amber-200/35 bg-[#12151f]/85 text-[#f0c775]">
          <IconPaw class="size-5" />
        </div>
        <div class="leading-tight">
          <div class="text-sm font-bold tracking-[0.16em] text-[#f5e3be] uppercase">Fox Sphere</div>
          <div class="text-xs text-zinc-400">luckyfoxcode · live</div>
        </div>
      </div>

      <div class="glass-panel flex h-11 items-center gap-4 rounded-xl px-4">
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-[#f0c775]" />
          <span class="text-xs font-semibold tracking-[0.14em] text-zinc-200 uppercase">Скоро начинаем</span>
        </div>
        <span class="h-4 w-px bg-amber-200/20" />
        <div class="flex items-center gap-2">
          <IconLotteryWheel class="size-4 text-[#e0b265]" />
          <span class="mono-num text-sm font-bold text-[#f7e3bd]">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
        </div>
      </div>
    </header>

    <!-- Main asymmetric layout: Hero title & timer left, live airy chat right -->
    <main class="relative z-10 flex h-[740px] items-center justify-between px-12">
      <section class="flex max-w-[900px] flex-col">
        <div class="mb-5 flex items-center gap-3">
          <span class="h-px w-10 bg-amber-200/50" />
          <span class="text-xs font-semibold tracking-[0.26em] text-[#f0c775] uppercase">Live Coding · Games</span>
        </div>

        <h1 class="text-[88px] leading-[0.98] font-extrabold tracking-tight text-white">
          Starting<br />
          <span class="text-[#f0c775]">soon.</span>
        </h1>

        <p class="mt-6 max-w-lg text-lg leading-relaxed text-zinc-300/85">
          Заваривай чай, выбирай героя в чате и пиши <span class="mono-num rounded bg-amber-200/12 px-1.5 py-0.5 text-base font-semibold text-[#f3cf8d]">!spin</span> пока разогреваемся.
        </p>

        <!-- Countdown glass card -->
        <div class="mt-9 flex items-center gap-5">
          <div class="glass-panel flex items-center gap-4 rounded-2xl px-6 py-4">
            <div class="mono-num text-5xl leading-none font-bold tracking-tight text-white">04:58</div>
            <div class="flex flex-col border-l border-amber-200/20 pl-4 leading-tight">
              <span class="text-[11px] font-semibold tracking-[0.16em] text-[#f0c775] uppercase">До старта</span>
              <span class="mt-0.5 text-xs text-zinc-400">stream timer</span>
            </div>
          </div>

          <!-- Compact Fox Radio player -->
          <div class="glass-panel relative flex w-84 items-center gap-3 overflow-hidden rounded-2xl p-2.5">
            <div class="size-12 shrink-0 overflow-hidden rounded-lg ring-1 ring-amber-200/20">
              <ProtoAlbumArt tone="warm" />
            </div>
            <div class="min-w-0 flex-1 pr-1">
              <div class="truncate text-sm font-semibold text-white">{{ PROTO_MUSIC.title }}</div>
              <div class="truncate text-xs text-zinc-400">{{ PROTO_MUSIC.artist }}</div>
            </div>
            <span class="mono-num shrink-0 pr-1 text-xs text-zinc-300">{{ PROTO_MUSIC.elapsed }}</span>
            <div class="absolute right-0 bottom-0 left-0 h-[2px] bg-white/10">
              <div class="h-full bg-[#f0c775]" :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }" />
            </div>
          </div>
        </div>
      </section>

      <!-- Live chat column (same airy Fox Glass style with medals & titles) -->
      <aside class="flex w-[440px] flex-col gap-2.5">
        <div class="mb-1 flex items-center justify-between px-1">
          <span class="text-[11px] font-semibold tracking-[0.2em] text-zinc-300/80 uppercase">Live Chat</span>
          <span class="mono-num text-[11px] text-zinc-500">warming up</span>
        </div>
        <ul class="flex flex-col gap-2">
          <li
            v-for="msg in PROTO_CHAT_MESSAGES"
            :key="msg.id"
            class="flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5"
            :class="msg.isHighlight ? 'glass-panel ring-1 ring-amber-200/40' : 'chat-row'"
          >
            <component :is="getMedal(msg.level, msg.isBroadcaster, msg.isBot)" class="mt-0.5 size-8 shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-x-1.5 leading-none">
                <span class="text-sm font-bold" :style="{ color: msg.color }">{{ msg.displayName }}</span>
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
              <p class="mt-1 text-sm leading-snug text-zinc-100/95">{{ msg.text }}</p>
            </div>
          </li>
        </ul>
      </aside>
    </main>

    <!-- Bottom lane: real hero sprites strolling across the waiting screen -->
    <div class="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-amber-200/20 to-transparent" />
    <div
      v-for="hero in PROTO_HEROES"
      :key="hero.id"
      class="absolute bottom-14 flex flex-col items-center"
      :style="{ left: `${hero.leftPx - 280}px`, transform: 'translateX(-50%)' }"
    >
      <div class="mb-1 rounded-full bg-zinc-950/65 px-2.5 py-0.5 text-[11px] font-bold" :style="{ color: hero.color }">
        {{ hero.displayName }}
      </div>
      <div class="size-24 bg-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]" :style="getProtoPortrait(hero.heroId)" />
    </div>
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
</style>
