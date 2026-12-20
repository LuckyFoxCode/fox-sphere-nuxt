<script setup lang="ts">
// Throwaway UI prototype route: /dev/overlay-prototype
// Question: "Five radically different overlay style directions (4 new + current oatmeal baseline),
// switchable via ?variant=, rendered at 1920×1080 over realistic stream backdrops."
import type { Component } from 'vue';
import ProtoVariantArcade from '~/components/dev/overlay-prototype/ProtoVariantArcade.vue';
import ProtoVariantBroadcast from '~/components/dev/overlay-prototype/ProtoVariantBroadcast.vue';
import ProtoVariantCurrent from '~/components/dev/overlay-prototype/ProtoVariantCurrent.vue';
import ProtoVariantHybrid from '~/components/dev/overlay-prototype/ProtoVariantHybrid.vue';
import ProtoVariantLedger from '~/components/dev/overlay-prototype/ProtoVariantLedger.vue';
import ProtoVariantMinimal from '~/components/dev/overlay-prototype/ProtoVariantMinimal.vue';
import {
  PROTO_ALERTS,
  PROTO_BACKDROPS,
  PROTO_VARIANTS,
  type ProtoAlertKind,
  type ProtoBackdropKey,
  type ProtoVariantMeta,
} from '~/components/dev/overlay-prototype/protoData';
import type { SwitcherItem } from '~/components/dev/PrototypeSwitcher.vue';

// Load expressive fonts strictly inside this throwaway prototype (production would self-host via @fontsource).
useHead({
  title: 'Overlay Style Prototype — fox-sphere',
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&family=Cinzel:wght@600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap',
    },
  ],
});

const route = useRoute();
const router = useRouter();

const isVariantKey = (value: unknown): value is ProtoVariantMeta['key'] =>
  typeof value === 'string' && PROTO_VARIANTS.some((v) => v.key === value);

const isBackdropKey = (value: unknown): value is ProtoBackdropKey =>
  typeof value === 'string' && PROTO_BACKDROPS.some((b) => b.key === value);

const isAlertKey = (value: unknown): value is ProtoAlertKind =>
  typeof value === 'string' && value in PROTO_ALERTS;

const currentVariant = computed<ProtoVariantMeta['key']>(() =>
  isVariantKey(route.query.variant) ? route.query.variant : 'hybrid',
);

const currentBackdrop = computed<ProtoBackdropKey>(() =>
  isBackdropKey(route.query.bg) ? route.query.bg : 'dark-game',
);

const currentAlert = computed<ProtoAlertKind>(() =>
  isAlertKey(route.query.alert) ? route.query.alert : 'raid',
);

const setQuery = (patch: Record<string, string>) => {
  router.replace({ query: { ...route.query, ...patch } });
};

const switcherItems = computed<SwitcherItem[]>(() =>
  PROTO_VARIANTS.map((v) => ({
    key: v.key,
    label: v.name,
    hint: `${v.tagline} — ${v.mood}`,
  })),
);

const alertKeys = Object.keys(PROTO_ALERTS) as ProtoAlertKind[];

const variantComponent = computed<Component>(() => {
  switch (currentVariant.value) {
    case 'broadcast': return ProtoVariantBroadcast;
    case 'arcade': return ProtoVariantArcade;
    case 'ledger': return ProtoVariantLedger;
    case 'minimal': return ProtoVariantMinimal;
    case 'current': return ProtoVariantCurrent;
    default: return ProtoVariantHybrid;
  }
});

const activeMeta = computed(
  () => PROTO_VARIANTS.find((v) => v.key === currentVariant.value) ?? PROTO_VARIANTS[0]!,
);

const codeLines = [
  { num: 1, text: 'export async function handleRaidBossHit(player: Viewer, dmg: number) {', dim: false },
  { num: 2, text: '  const state = await bossStore.getActive();', dim: true },
  { num: 3, text: '  if (!state || state.phase !== "combat") return null;', dim: false },
  { num: 4, text: '  const crit = Math.random() < player.critChance;', dim: false },
  { num: 5, text: '  const finalDamage = Math.round(dmg * (crit ? 1.85 : 1));', dim: false },
  { num: 6, text: '  state.hp = Math.max(0, state.hp - finalDamage);', dim: false },
  { num: 7, text: '  io.emit("boss:damage", { user: player.name, finalDamage, crit });', dim: false },
  { num: 8, text: '  if (state.hp === 0) await settleBossRewards(state);', dim: true },
  { num: 9, text: '  return state;', dim: false },
  { num: 10, text: '}', dim: false },
];
</script>

<template>
  <div class="relative h-screen w-screen overflow-hidden bg-zinc-950">
    <!-- Backdrop layer simulating real stream content -->
    <div v-if="currentBackdrop === 'dark-game'" class="backdrop-dark-game pointer-events-none fixed inset-0">
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_42%,rgba(255,122,47,0.22),transparent_52%),radial-gradient(ellipse_at_28%_20%,rgba(56,189,248,0.16),transparent_48%),linear-gradient(160deg,#0c1020_0%,#171b2d_42%,#0e141c_100%)]" />
      <!-- Subtle painted horizon silhouettes representing a moody game scene -->
      <svg class="absolute inset-x-0 bottom-0 h-[55%] w-full opacity-45" viewBox="0 0 1920 580" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 320 L260 210 L510 300 L820 140 L1140 270 L1460 120 L1760 240 L1920 190 L1920 580 L0 580 Z" fill="#090d16" />
        <path d="M0 410 L320 330 L640 420 L980 290 L1320 380 L1660 270 L1920 340 L1920 580 L0 580 Z" fill="#06080f" />
      </svg>
    </div>

    <div v-else-if="currentBackdrop === 'bright-game'" class="pointer-events-none fixed inset-0">
      <div class="absolute inset-0 bg-[linear-gradient(180deg,#5db8f5_0%,#9be0fa_38%,#e6f7b5_68%,#6bbf59_100%)]" />
      <div class="absolute top-16 left-[58%] size-36 rounded-full bg-[#fff5b8] shadow-[0_0_90px_rgba(255,238,136,0.9)]" />
      <svg class="absolute inset-x-0 bottom-0 h-[48%] w-full" viewBox="0 0 1920 500" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 240 Q320 110 680 220 T1420 170 T1920 230 L1920 500 L0 500 Z" fill="#4fa84d" />
        <path d="M0 330 Q460 220 960 320 T1920 290 L1920 500 L0 500 Z" fill="#3a8938" />
        <rect x="0" y="425" width="1920" height="75" fill="#7c5c3e" />
      </svg>
    </div>

    <div v-else-if="currentBackdrop === 'ide'" class="pointer-events-none fixed inset-0 flex items-center justify-center bg-[#18181c] p-16 pl-[26rem]">
      <div class="w-full max-w-4xl overflow-hidden rounded-xl border border-white/10 bg-[#1e1e24] shadow-2xl" style="font-family: 'JetBrains Mono', ui-monospace, monospace">
        <div class="flex items-center gap-2 border-b border-white/8 bg-[#16161b] px-4 py-2.5 text-xs text-zinc-400">
          <span class="size-2.5 rounded-full bg-rose-400/80" />
          <span class="size-2.5 rounded-full bg-amber-300/80" />
          <span class="size-2.5 rounded-full bg-emerald-400/80" />
          <span class="ml-3 text-zinc-300">bot/src/games/raidBoss.ts</span>
        </div>
        <div class="space-y-2 p-6 text-lg leading-relaxed">
          <div v-for="line in codeLines" :key="line.num" class="flex gap-5" :class="line.dim ? 'text-zinc-500' : 'text-zinc-200'">
            <span class="w-6 text-right text-zinc-600 select-none">{{ line.num }}</span>
            <pre class="whitespace-pre">{{ line.text }}</pre>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="backdrop-checker pointer-events-none fixed inset-0" />

    <!-- Scaled 1920×1080 overlay stage rendering the active variant -->
    <OverlayStage>
      <!-- Subtle center watermark label telling the viewer which concept they're inspecting -->
      <div class="pointer-events-none absolute top-22 left-1/2 -translate-x-1/2 text-center" style="font-family: system-ui, -apple-system, sans-serif">
        <span class="rounded-full border border-white/15 bg-zinc-950/75 px-3.5 py-1 text-xs font-medium tracking-wide text-zinc-100 shadow-lg backdrop-blur-xs">
          {{ activeMeta.name }} · {{ activeMeta.tagline }}
        </span>
      </div>

      <component :is="variantComponent" :alert-kind="currentAlert" />
    </OverlayStage>

    <!-- Floating bottom switcher bar (arrows + variant name + backdrop & alert toggles) -->
    <PrototypeSwitcher
      :items="switcherItems"
      :current="currentVariant"
      @select="(key) => setQuery({ variant: key })"
    >
      <template #extra>
        <div class="flex items-center gap-1" title="Фон стрима">
          <button
            v-for="bg in PROTO_BACKDROPS"
            :key="bg.key"
            type="button"
            class="shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition"
            :class="
              currentBackdrop === bg.key
                ? 'bg-white text-zinc-950'
                : 'text-zinc-300 hover:bg-white/10'
            "
            @click="setQuery({ bg: bg.key })"
          >
            {{ bg.label }}
          </button>
        </div>
        <span class="h-4 w-px bg-white/15" />
        <div class="flex items-center gap-1" title="Тип алерта">
          <button
            v-for="kind in alertKeys"
            :key="kind"
            type="button"
            class="shrink-0 cursor-pointer rounded-full px-2 py-1 text-[11px] font-medium whitespace-nowrap transition"
            :class="
              currentAlert === kind
                ? 'bg-amber-300 text-zinc-950'
                : 'text-zinc-300 hover:bg-white/10'
            "
            @click="setQuery({ alert: kind })"
          >
            {{ PROTO_ALERTS[kind].label }}
          </button>
        </div>
      </template>
    </PrototypeSwitcher>
  </div>
</template>

<style scoped>
.backdrop-checker {
  background-color: #1f2229;
  background-image:
    linear-gradient(45deg, #2a2e38 25%, transparent 25%),
    linear-gradient(-45deg, #2a2e38 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #2a2e38 75%),
    linear-gradient(-45deg, transparent 75%, #2a2e38 75%);
  background-size: 32px 32px;
  background-position: 0 0, 0 16px, 16px -16px, -16px 0;
}
</style>
