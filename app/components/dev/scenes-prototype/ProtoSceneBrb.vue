<script setup lang="ts">
// Be Right Back prototype in Fox Glass style (throwaway).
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

const brbCommands = [
  { cmd: '!spin', hint: 'Крутить рулетку' },
  { cmd: '!fish', hint: 'Закинуть удочку' },
  { cmd: '!duel', hint: 'Вызвать на дуэль' },
  { cmd: '!shop', hint: 'Магазин героев' },
];
</script>

<template>
  <div class="fox-glass-scene relative size-full overflow-hidden text-zinc-100">
    <ProtoSceneBackdrop mood="brb" />

    <!-- Header bar -->
    <header class="relative z-10 flex items-center justify-between px-12 pt-9">
      <div class="flex items-center gap-3">
        <div class="flex size-10 items-center justify-center rounded-xl border border-amber-200/35 bg-[#12151f]/85 text-[#f0c775]">
          <IconPaw class="size-5" />
        </div>
        <span class="text-sm font-bold tracking-[0.16em] text-[#f5e3be] uppercase">Fox Sphere</span>
      </div>

      <!-- Compact Fox Glass music pill -->
      <div class="glass-panel relative flex w-88 items-center gap-3 overflow-hidden rounded-xl p-2">
        <div class="size-10 shrink-0 overflow-hidden rounded-lg ring-1 ring-amber-200/20">
          <ProtoAlbumArt tone="midnight" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate text-xs font-semibold text-white">{{ PROTO_MUSIC.title }}</div>
          <div class="truncate text-[11px] text-zinc-400">{{ PROTO_MUSIC.artist }}</div>
        </div>
        <span class="mono-num shrink-0 pr-1 text-xs text-zinc-300">{{ PROTO_MUSIC.elapsed }}</span>
        <div class="absolute right-0 bottom-0 left-0 h-[2px] bg-white/10">
          <div class="h-full bg-[#7cc4fa]" :style="{ width: `${PROTO_MUSIC.ratio * 100}%` }" />
        </div>
      </div>
    </header>

    <main class="relative z-10 flex h-[740px] items-center justify-between px-12">
      <!-- Centered calm pause card -->
      <section class="flex w-[920px] flex-col">
        <div class="mb-5 flex items-center gap-3">
          <span class="flex size-7 items-center justify-center rounded-lg border border-sky-300/35 bg-sky-300/12">
            <svg viewBox="0 0 16 16" class="size-3.5 fill-sky-200" aria-hidden="true">
              <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
              <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
            </svg>
          </span>
          <span class="text-xs font-semibold tracking-[0.24em] text-sky-200/90 uppercase">Short Break</span>
        </div>

        <h1 class="text-[84px] leading-[1.0] font-extrabold tracking-tight text-white">
          Be right<br />
          <span class="text-[#f0c775]">back.</span>
        </h1>

        <p class="mt-5 max-w-lg text-lg text-zinc-300/85">
          Отошёл буквально на пару минут. Пока чат не скучает — мини-игры работают:
        </p>

        <!-- Interactive command hints + live bank -->
        <div class="mt-8 flex flex-wrap items-center gap-3">
          <div
            v-for="item in brbCommands"
            :key="item.cmd"
            class="glass-panel flex items-center gap-2.5 rounded-xl px-4 py-2.5"
          >
            <span class="mono-num rounded bg-amber-200/14 px-2 py-0.5 text-sm font-bold text-[#f3cf8d]">
              {{ item.cmd }}
            </span>
            <span class="text-sm text-zinc-300">{{ item.hint }}</span>
          </div>
        </div>

        <div class="mt-6 flex items-center gap-4">
          <div class="glass-panel flex items-center gap-3 rounded-xl px-4 py-2.5">
            <IconLotteryWheel class="size-5 text-[#e0b265]" />
            <span class="text-xs font-medium text-zinc-400">Банк рулетки</span>
            <span class="mono-num text-lg font-bold text-[#f7e3bd]">{{ PROTO_STREAM.bank.toLocaleString('en-US') }}</span>
          </div>
          <div class="glass-panel flex items-center gap-3 rounded-xl px-4 py-2.5">
            <span class="size-2 rounded-full bg-sky-300" />
            <span class="text-xs font-medium text-zinc-400">Вернусь через</span>
            <span class="mono-num text-lg font-bold text-white">03:20</span>
          </div>
        </div>
      </section>

      <!-- Airy chat column -->
      <aside class="flex w-[440px] flex-col gap-2">
        <div class="mb-1 flex items-center justify-between px-1">
          <span class="text-[11px] font-semibold tracking-[0.2em] text-zinc-300/80 uppercase">Chat stays live</span>
        </div>
        <div
          v-for="msg in PROTO_CHAT_MESSAGES.slice(1)"
          :key="msg.id"
          class="chat-row flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5"
          :class="msg.isHighlight ? 'glass-panel ring-1 ring-amber-200/35' : ''"
        >
          <component :is="getMedal(msg.level, msg.isBroadcaster, msg.isBot)" class="mt-0.5 size-8 shrink-0" />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-x-1.5 leading-none">
              <span class="text-sm font-bold" :style="{ color: msg.color }">{{ msg.displayName }}</span>
              <span class="text-[10px] font-semibold tracking-[0.12em] text-[#e2d9c8] uppercase opacity-85">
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
        </div>
      </aside>
    </main>

    <!-- Bottom lane heroes -->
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
