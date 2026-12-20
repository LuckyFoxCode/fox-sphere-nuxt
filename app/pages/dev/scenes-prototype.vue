<script setup lang="ts">
// Throwaway UI prototype route: /dev/scenes-prototype
// Shows Starting Soon, BRB, Ending, and Just Chatting scenes in the unified "Fox Glass" style.
import type { Component } from 'vue';
import type { SwitcherItem } from '~/components/dev/PrototypeSwitcher.vue';
import ProtoSceneBrb from '~/components/dev/scenes-prototype/ProtoSceneBrb.vue';
import ProtoSceneChatting from '~/components/dev/scenes-prototype/ProtoSceneChatting.vue';
import ProtoSceneEnding from '~/components/dev/scenes-prototype/ProtoSceneEnding.vue';
import ProtoSceneStarting from '~/components/dev/scenes-prototype/ProtoSceneStarting.vue';

useHead({
  title: 'Stream Scenes Prototype (Fox Glass) — fox-sphere',
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap',
    },
  ],
});

type SceneKey = 'starting' | 'brb' | 'ending' | 'chatting';

const SCENES: readonly SwitcherItem[] = [
  { key: 'starting', label: 'Starting Soon' },
  { key: 'brb', label: 'Be Right Back' },
  { key: 'ending', label: 'Stream Ending' },
  { key: 'chatting', label: 'Just Chatting' },
];

const route = useRoute();
const router = useRouter();

const isSceneKey = (value: unknown): value is SceneKey =>
  typeof value === 'string' && SCENES.some((s) => s.key === value);

const currentScene = computed<SceneKey>(() =>
  isSceneKey(route.query.scene) ? route.query.scene : 'starting',
);

const selectScene = (key: string) => {
  router.replace({ query: { ...route.query, scene: key } });
};

const sceneComponent = computed<Component>(() => {
  switch (currentScene.value) {
    case 'brb': return ProtoSceneBrb;
    case 'ending': return ProtoSceneEnding;
    case 'chatting': return ProtoSceneChatting;
    default: return ProtoSceneStarting;
  }
});
</script>

<template>
  <div class="relative h-screen w-screen overflow-hidden bg-[#0b0d14]">
    <OverlayStage>
      <component :is="sceneComponent" />
    </OverlayStage>

    <PrototypeSwitcher
      :items="SCENES"
      :current="currentScene"
      @select="selectScene"
    >
      <template #extra>
        <NuxtLink
          to="/dev/overlay-prototype?variant=hybrid"
          class="shrink-0 rounded-full px-3 py-1 text-[11px] font-medium whitespace-nowrap text-amber-200 transition hover:bg-white/10"
        >
          ← К оверлею (Fox Glass)
        </NuxtLink>
      </template>
    </PrototypeSwitcher>
  </div>
</template>
