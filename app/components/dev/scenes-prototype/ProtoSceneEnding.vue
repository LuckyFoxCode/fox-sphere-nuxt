<script setup lang="ts">
// Stream Ending / Recap prototype in Fox Glass style (throwaway).
import { PROTO_HEROES, PROTO_MUSIC, PROTO_STREAM, getProtoPortrait, getProtoRankTitle } from '~/components/dev/overlay-prototype/protoData';

const topViewers = [
  { place: 1, name: 'KiraNight', color: '#c084fc', heroId: 'thug', level: 73, stat: '1,240 XP' },
  { place: 2, name: 'Artem_UI', color: '#f472b6', heroId: 'robber', level: 52, stat: '980 XP' },
  { place: 3, name: 'PixelFox_Dev', color: '#2dd4bf', heroId: 'assassin', level: 39, stat: '710 XP' },
];

const streamRecap = [
  { label: 'Уровень стрима', value: `Lv ${PROTO_STREAM.level}` },
  { label: 'Банк рулетки', value: PROTO_STREAM.bank.toLocaleString('en-US') },
  { label: 'Новых фолловеров', value: '+14' },
];
</script>

<template>
  <div class="fox-glass-scene relative size-full overflow-hidden text-zinc-100">
    <ProtoSceneBackdrop mood="ending" />

    <header class="relative z-10 flex items-center justify-between px-12 pt-9">
      <div class="flex items-center gap-3">
        <div class="flex size-10 items-center justify-center rounded-xl border border-amber-200/35 bg-[#12151f]/85 text-[#f0c775]">
          <IconPaw class="size-5" />
        </div>
        <span class="text-sm font-bold tracking-[0.16em] text-[#f5e3be] uppercase">Fox Sphere</span>
      </div>

      <div class="glass-panel flex items-center gap-3 rounded-xl px-4 py-2 text-xs text-zinc-300">
        <span>Команды, герои и профиль зрителя</span>
        <span class="h-3.5 w-px bg-amber-200/25" />
        <span class="mono-num font-semibold text-[#f3cf8d]">twitch.tv/luckyfoxcode</span>
      </div>
    </header>

    <main class="relative z-10 flex h-[740px] flex-col items-center justify-center px-12 text-center">
      <div class="mb-4 flex items-center gap-3">
        <span class="h-px w-10 bg-amber-200/45" />
        <span class="text-xs font-semibold tracking-[0.26em] text-[#f0c775] uppercase">Stream Finished</span>
        <span class="h-px w-10 bg-amber-200/45" />
      </div>

      <h1 class="text-[78px] leading-[1.0] font-extrabold tracking-tight text-white">
        Thanks for <span class="text-[#f0c775]">watching.</span>
      </h1>
      <p class="mt-4 max-w-xl text-lg text-zinc-300/85">
        Спасибо всем за эфир, сообщения и рейды. До скорой встречи на следующем стриме!
      </p>

      <!-- Recap stat tiles -->
      <div class="mt-9 flex items-center gap-4">
        <div
          v-for="item in streamRecap"
          :key="item.label"
          class="glass-panel flex min-w-52 flex-col items-center rounded-2xl px-6 py-4"
        >
          <span class="mono-num text-3xl font-bold text-[#f7e3bd]">{{ item.value }}</span>
          <span class="mt-1 text-xs font-medium tracking-wider text-zinc-400 uppercase">{{ item.label }}</span>
        </div>
      </div>

      <!-- Top-3 heroes of the stream -->
      <div class="mt-8 grid w-full max-w-4xl grid-cols-3 gap-4">
        <div
          v-for="viewer in topViewers"
          :key="viewer.name"
          class="glass-panel flex items-center gap-3.5 rounded-2xl px-4 py-3 text-left"
        >
          <div class="relative size-16 shrink-0 rounded-xl bg-zinc-950/60 ring-1 ring-amber-200/20">
            <div class="size-full bg-contain" :style="getProtoPortrait(viewer.heroId)" />
            <span class="mono-num absolute -top-2 -left-2 flex size-6 items-center justify-center rounded-full bg-[#f0c775] text-xs font-bold text-zinc-950">
              {{ viewer.place }}
            </span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-base font-bold" :style="{ color: viewer.color }">{{ viewer.name }}</div>
            <div class="text-[10px] font-semibold tracking-[0.14em] text-zinc-400 uppercase">
              {{ getProtoRankTitle(viewer.level) }}
            </div>
            <div class="mono-num mt-1 text-xs font-bold text-[#f3cf8d]">{{ viewer.stat }}</div>
          </div>
        </div>
      </div>

      <!-- Subtle Outro Track Pill -->
      <div class="glass-panel mt-8 flex items-center gap-3 rounded-full py-2 pr-5 pl-2.5">
        <div class="size-8 shrink-0 overflow-hidden rounded-full ring-1 ring-amber-200/25">
          <ProtoAlbumArt tone="warm" />
        </div>
        <span class="text-xs font-medium text-zinc-400">Outro:</span>
        <span class="text-sm font-semibold text-white">{{ PROTO_MUSIC.title }}</span>
        <span class="text-xs text-zinc-400">— {{ PROTO_MUSIC.artist }}</span>
      </div>
    </main>

    <!-- Quietly resting heroes bottom-right -->
    <div
      v-for="hero in PROTO_HEROES"
      :key="hero.id"
      class="absolute bottom-14 flex flex-col items-center opacity-70"
      :style="{ left: `${hero.leftPx + 180}px`, transform: 'translateX(-50%)' }"
    >
      <div class="size-20 bg-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]" :style="getProtoPortrait(hero.heroId)" />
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
</style>
