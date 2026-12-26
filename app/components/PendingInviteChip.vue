<script setup lang="ts">
// Компактный однострочный чип Fox Glass для ожидания ответа (!duel и !tower party):
// понятная подпись (DUEL / BOSS PARTY, кто кого зовёт, этаж босса и подсказка `type !accept`)
// + плавно тающая полоска на 60 с снизу.
// - placement="arena" (по умолчанию, /overlay/scene): справа над полосой героев (или над ареной Башни).
// - placement="top-center" (сцены Starting / BRB / Chatting): по центру верхней строки, не перекрывая чат и камеру.
const props = withDefaults(
  defineProps<{
    placement?: 'arena' | 'top-center';
  }>(),
  { placement: 'arena' },
);

const inviteStore = useInviteStore();
const towerStore = useTowerStore();

const invite = computed(() => inviteStore.invite);
const isParty = computed(() => invite.value?.kind === 'tower-party');

const barStyle = computed(() => {
  const current = invite.value;
  if (!current) return {};
  const leftMs = Math.max(0, current.expiresAt - Date.now());
  const ratio = Math.min(1, leftMs / current.durationMs);
  return {
    '--invite-start': String(ratio),
    '--invite-duration': `${leftMs}ms`,
  };
});

const positionClass = computed(() => {
  if (props.placement === 'top-center') {
    return 'top-4 left-1/2 -translate-x-1/2';
  }
  return towerStore.current ? 'right-5 bottom-[580px]' : 'right-5 bottom-64';
});
</script>

<template>
  <Transition name="invite-fade">
    <GlassFrame
      v-if="invite"
      :key="invite.id"
      surface="strong"
      class="pointer-events-none absolute z-30 overflow-hidden rounded-xl transition-[bottom,top] duration-200 ease-out"
      :class="positionClass"
    >
      <div class="flex items-center gap-2.5 px-3.5 py-2 text-sm leading-none whitespace-nowrap">
        <span
          class="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-bold tracking-[0.12em] uppercase"
          :class="
            isParty
              ? 'border-sky-300/35 bg-sky-500/15 text-sky-200'
              : 'border-amber-300/35 bg-amber-500/15 text-amber-200'
          "
        >
          <span aria-hidden="true">{{ isParty ? '🛡' : '⚔' }}</span>
          <span>{{ isParty ? 'Boss Party' : 'Duel' }}</span>
        </span>

        <span class="max-w-[130px] truncate font-semibold text-zinc-100">{{ invite.from }}</span>
        <span class="text-xs text-zinc-400">{{ isParty ? 'invites' : 'challenges' }}</span>
        <span class="max-w-[130px] truncate font-semibold text-glass-brass-text">{{ invite.to }}</span>

        <template v-if="isParty && invite.floor">
          <span class="text-xs text-zinc-500" aria-hidden="true">·</span>
          <span class="font-mono text-xs font-semibold text-sky-200">Floor {{ invite.floor }}</span>
        </template>

        <span class="fox-divider h-3.5 w-px" />

        <span class="text-xs text-zinc-400">type</span>
        <span class="rounded bg-amber-200/14 px-1.5 py-0.5 font-mono-hud text-xs font-bold text-glass-brass-text">
          {{ invite.command }}
        </span>
      </div>

      <!-- Плавно тающая полоска таймера (60 с) -->
      <div class="h-[3px] w-full bg-white/8">
        <div
          class="invite-bar h-full origin-left"
          :class="
            isParty
              ? 'bg-gradient-to-r from-sky-400/90 to-teal-300/90'
              : 'bg-gradient-to-r from-amber-400/90 to-orange-300/90'
          "
          :style="barStyle"
        />
      </div>
    </GlassFrame>
  </Transition>
</template>

<style scoped>
.invite-fade-enter-active,
.invite-fade-leave-active {
  transition: opacity 220ms ease, transform 220ms ease;
}
.invite-fade-enter-from,
.invite-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes invite-drain {
  from {
    transform: scaleX(var(--invite-start, 1));
  }
  to {
    transform: scaleX(0);
  }
}

.invite-bar {
  animation-name: invite-drain;
  animation-duration: var(--invite-duration, 60000ms);
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}
</style>
