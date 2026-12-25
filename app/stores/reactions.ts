import { defineStore } from 'pinia';
import type { ChatReactionPayload } from '#shared/events';

// Последняя реакция чата из сокета. `seq` растёт на каждое событие, чтобы слой реакций
// реагировал даже на два одинаковых события подряд.
export const useReactionsStore = defineStore('reactions', () => {
  const latest = ref<ChatReactionPayload | null>(null);
  const seq = ref(0);

  const onReaction = (payload: ChatReactionPayload) => {
    latest.value = payload;
    seq.value += 1;
  };

  return { latest, seq, onReaction };
});
