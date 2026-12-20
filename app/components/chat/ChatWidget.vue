<script setup lang="ts">
import type { ChatMessagePayload } from '#shared/events';

defineProps<{ messages: ChatMessagePayload[] }>();
</script>

<template>
  <div class="flex h-181.25 flex-col justify-end overflow-hidden">
    <ChatMessageList :messages="messages" />
  </div>
</template>
