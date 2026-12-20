<script setup lang="ts">
import type { ChatMessagePayload } from '#shared/events';

defineProps<{ messages: ChatMessagePayload[] }>();
</script>

<template>
  <TransitionGroup
    tag="ul"
    name="chat-list"
    class="relative flex h-full flex-1 flex-col justify-end gap-2 overflow-hidden px-1 py-2"
  >
    <ChatMessageItem
      v-for="message in messages"
      :key="message.id"
      :message="message"
      class="chat-item"
    />
  </TransitionGroup>
</template>

<style scoped>
.chat-list-enter-from {
  opacity: 0;
  transform: translateY(100%) scale(0.92);
}

.chat-list-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

.chat-list-move,
.chat-list-enter-active,
.chat-list-leave-active {
  transition: all 0.45s cubic-bezier(0.16, 1, 0.3, 1);
}

.chat-list-leave-active {
  position: absolute;
  left: 0.25rem;
  right: 0.25rem;
}
</style>
