<script setup lang="ts">
import type { ChatMessagePayload } from '#shared/events';

defineProps<{ messages: ChatMessagePayload[] }>();

// Фиксируем реальные координаты перед position: absolute, чтобы в flex-col justify-end
// уходящее сообщение не прыгало при быстром спаме и вытеснении
const pinLeavingItem = (el: Element) => {
  const html = el as HTMLElement;
  html.style.top = `${html.offsetTop}px`;
  html.style.left = `${html.offsetLeft}px`;
  html.style.width = `${html.offsetWidth}px`;
};
</script>

<template>
  <TransitionGroup
    tag="ul"
    name="chat-list"
    class="chat-list relative flex h-full flex-1 flex-col justify-end gap-2 overflow-hidden px-1 py-2"
    @before-leave="pinLeavingItem"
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
.chat-list {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 56px, #000 100%);
  mask-image: linear-gradient(to bottom, transparent 0%, #000 56px, #000 100%);
}

.chat-item {
  will-change: transform, opacity;
}

.chat-list-enter-from {
  opacity: 0;
  transform: translate3d(0, 22px, 0) scale(0.975);
}

.chat-list-leave-to {
  opacity: 0;
  transform: translate3d(0, -14px, 0) scale(0.97);
}

.chat-list-enter-active {
  transition:
    opacity 320ms var(--glass-ease-out),
    transform 390ms var(--glass-ease-out);
}

.chat-list-move {
  transition: transform 360ms var(--glass-ease-out);
}

.chat-list-leave-active {
  position: absolute;
  pointer-events: none;
  z-index: 0;
  transition:
    opacity 260ms var(--glass-ease-in),
    transform 290ms var(--glass-ease-in);
}

@media (prefers-reduced-motion: reduce) {
  .chat-list-enter-active,
  .chat-list-leave-active,
  .chat-list-move {
    transition: opacity 120ms ease;
  }
  .chat-list-enter-from,
  .chat-list-leave-to {
    transform: none;
  }
}
</style>
