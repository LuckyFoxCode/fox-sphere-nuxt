<script setup lang="ts">
// Reusable Fox Glass chat panel for scenes: renders real ChatMessageList (medals, rank titles,
// role chips, Twitch emotes, auto-lifted nick colors) and a quiet placeholder when chat is empty.
import type { ChatMessagePayload } from '#shared/events';

withDefaults(
  defineProps<{
    messages: ChatMessagePayload[];
    label?: string;
    hint?: string;
    emptyText?: string;
  }>(),
  {
    label: 'Live Chat',
    hint: '',
    emptyText: 'Say hi in chat to appear here',
  },
);
</script>

<template>
  <aside class="flex min-h-0 flex-col">
    <div class="mb-2 flex items-center justify-between px-1">
      <div class="flex items-center gap-2">
        <span class="fox-live-dot size-1.5 rounded-full bg-glass-brass" />
        <span class="text-[11px] font-semibold tracking-[0.2em] text-zinc-300/85 uppercase">
          {{ label }}
        </span>
      </div>
      <span v-if="hint" class="fox-mono text-[11px] text-zinc-500">
        {{ hint }}
      </span>
    </div>

    <div v-if="messages.length > 0" class="flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
      <ChatMessageList :messages="messages" />
    </div>
    <GlassFrame
      v-else
      surface="row"
      class="mt-auto flex items-center justify-center rounded-2xl px-4 py-6 text-center text-sm text-zinc-400"
    >
      {{ emptyText }}
    </GlassFrame>
  </aside>
</template>
