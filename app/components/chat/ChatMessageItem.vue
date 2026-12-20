<script setup lang="ts">
import type { ChatMessagePayload } from '#shared/events';
import { getAnnounceStyle } from '~/utils/chat/announcementColors';
import { type ChatRole, CHAT_ROLE_STYLES, resolveChatRole } from '~/utils/chat/chatRoles';
import { parseTwitchEmotes } from '~/utils/chat/parseTwitchEmotes';
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';

const props = defineProps<{
  message: ChatMessagePayload;
}>();

const ROLE_META: Record<ChatRole, { color: string; bg: string; border: string; accent: string }> = {
  broadcaster: {
    color: '#fda4af',
    bg: 'rgba(251, 113, 133, 0.16)',
    border: 'rgba(251, 113, 133, 0.38)',
    accent: 'rgba(251, 113, 133, 0.72)',
  },
  bot: {
    color: '#bef264',
    bg: 'rgba(163, 230, 53, 0.14)',
    border: 'rgba(163, 230, 53, 0.36)',
    accent: 'rgba(163, 230, 53, 0.65)',
  },
  mod: {
    color: '#86efac',
    bg: 'rgba(74, 222, 128, 0.14)',
    border: 'rgba(74, 222, 128, 0.36)',
    accent: 'rgba(74, 222, 128, 0.65)',
  },
  vip: {
    color: '#f9a8d4',
    bg: 'rgba(244, 114, 182, 0.15)',
    border: 'rgba(244, 114, 182, 0.38)',
    accent: 'rgba(244, 114, 182, 0.68)',
  },
  sub: {
    color: '#d8b4fe',
    bg: 'rgba(192, 132, 252, 0.15)',
    border: 'rgba(192, 132, 252, 0.38)',
    accent: 'rgba(192, 132, 252, 0.68)',
  },
  follower: {
    color: '#67e8f9',
    bg: 'rgba(34, 211, 238, 0.12)',
    border: 'rgba(34, 211, 238, 0.32)',
    accent: 'rgba(34, 211, 238, 0.55)',
  },
  viewer: {
    color: '#93c5fd',
    bg: 'rgba(96, 165, 250, 0.12)',
    border: 'rgba(96, 165, 250, 0.25)',
    accent: 'rgba(235, 204, 148, 0.28)',
  },
};

const tokens = computed(() => parseTwitchEmotes(props.message.text, props.message.emotes));

/**
 * Титул и медаль берутся из одного конфига, поэтому не могут разойтись. Для стримера
 * `getRankConfigByLevel` отвечает `GAME MASTER`, для бота — `SYSTEM BOT`, для зрителя — титул
 * его уровня.
 */
const rank = computed(() =>
  getRankConfigByLevel(props.message.userLvl, props.message.isBroadcaster, props.message.isBot),
);

const medal = computed(() => RANK_BADGES[Math.min(rank.value.tier, MAX_ICON_TIER)]);
const role = computed(() => resolveChatRole(props.message));
const roleLabel = computed(() => CHAT_ROLE_STYLES[role.value].label);
const roleMeta = computed(() => ROLE_META[role.value]);

const announceStyle = computed(() =>
  props.message.isAnnouncement ? getAnnounceStyle(props.message.announceColor ?? 'blue') : null,
);

const rowStyle = computed(() => ({
  borderLeftWidth: '2px',
  borderLeftColor: announceStyle.value ? announceStyle.value.borderColor : roleMeta.value.accent,
  ...(announceStyle.value ? { borderColor: announceStyle.value.borderColor } : {}),
}));

const watchStreakSummary = computed(() => {
  const streak = props.message.watchStreak;
  if (!streak) return null;
  return `${streak.value} streams in a row · +${streak.reward} pts`;
});
</script>

<template>
  <GlassFrame
    as="li"
    surface="row"
    :highlight="message.isHighlight"
    :style="rowStyle"
    class="flex items-start gap-2.5 rounded-2xl px-3 py-2"
  >
    <component
      :is="medal"
      class="mt-0.5 size-9 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
    />

    <div class="min-w-0 flex-1">
      <!-- Ник прижат влево, титул и статус-чип разнесены вправо с разделителем — ничего не сливается -->
      <div class="flex items-center justify-between gap-2 leading-none">
        <div class="fox-text-shadow flex min-w-0 items-center gap-1.5">
          <span v-if="message.badges?.length" class="flex shrink-0 items-center gap-0.5">
            <img
              v-for="badge in message.badges"
              :key="badge"
              :src="badge"
              alt="badge"
              class="size-4 object-contain"
            />
          </span>
          <span
            :style="{ color: message.color }"
            class="truncate text-[14.5px] font-bold"
          >
            {{ message.displayName }}
          </span>
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          <span
            class="bg-clip-text text-[10px] font-bold tracking-[0.12em] text-transparent uppercase"
            :style="{ backgroundImage: rank.gradient }"
          >
            {{ rank.rankTitle }}
          </span>
          <span v-if="role !== 'viewer'" class="h-2.5 w-px bg-white/15" aria-hidden="true" />
          <span
            v-if="role !== 'viewer'"
            class="rounded-md border px-1.5 py-0.5 text-[9px] leading-none font-bold tracking-[0.08em] uppercase"
            :style="{
              color: roleMeta.color,
              background: roleMeta.bg,
              borderColor: roleMeta.border,
            }"
          >
            {{ roleLabel }}
          </span>
        </div>
      </div>

      <!-- Специальные метки (Announcement / Highlight / Watch Streak) выносим отдельно, не ломая строку ника -->
      <div
        v-if="message.isAnnouncement || message.isHighlight || message.watchStreak"
        class="mt-1 flex flex-wrap items-center gap-1.5 leading-none"
      >
        <span
          v-if="message.isAnnouncement"
          class="rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase"
          :style="{
            color: announceStyle?.borderColor,
            borderColor: announceStyle?.borderColor,
            background: 'rgba(14, 16, 23, 0.72)',
          }"
        >
          Announce
        </span>
        <span
          v-if="message.isHighlight"
          class="rounded border border-amber-200/35 bg-amber-200/16 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-glass-brass-text uppercase"
        >
          Highlight
        </span>
        <span
          v-if="message.watchStreak"
          class="rounded border border-amber-300/35 bg-amber-400/16 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-200 uppercase"
        >
          Streak
        </span>
      </div>

      <p
        v-if="watchStreakSummary"
        class="fox-text-shadow mt-1 text-xs leading-snug font-semibold text-amber-200"
      >
        {{ watchStreakSummary }}
      </p>

      <p
        v-if="message.text"
        class="fox-text-shadow mt-1 text-[14.5px] leading-snug font-medium wrap-break-word text-white/95"
        :class="{ italic: message.watchStreak || message.isAction }"
      >
        <template v-for="(token, index) in tokens" :key="index">
          <span v-if="token.type === 'text'">{{ token.content }}</span>
          <span v-else-if="token.type === 'link'" class="text-sky-300 underline decoration-sky-300/40">{{ token.content }}</span>
          <TwitchEmote
            v-else
            :url="token.url"
            :name="token.name"
            :size="26"
          />
        </template>
      </p>
    </div>
  </GlassFrame>
</template>
