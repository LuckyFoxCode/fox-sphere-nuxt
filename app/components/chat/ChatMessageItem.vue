<script setup lang="ts">
import type { ChatMessagePayload } from '#shared/events';
import { getAnnounceStyle } from '~/utils/chat/announcementColors';
import { type ChatRole, CHAT_ROLE_STYLES, resolveChatRole } from '~/utils/chat/chatRoles';
import { parseTwitchEmotes } from '~/utils/chat/parseTwitchEmotes';
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';

const props = defineProps<{
  message: ChatMessagePayload;
}>();

interface RoleTheme {
  headerBg: string;
  bodyBg: string;
  border: string;
  chipColor: string;
  chipBg: string;
  chipBorder: string;
}

const ROLE_THEMES: Record<ChatRole, RoleTheme> = {
  broadcaster: {
    headerBg: 'linear-gradient(90deg, #9f1239 0%, #be123c 55%, #881337 100%)',
    bodyBg: 'linear-gradient(180deg, #fff5f7 0%, #fce7ee 100%)',
    border: '#be123c',
    chipColor: '#ffe4e6',
    chipBg: 'rgba(76, 5, 25, 0.72)',
    chipBorder: 'rgba(251, 113, 133, 0.65)',
  },
  bot: {
    headerBg: 'linear-gradient(90deg, #3f6212 0%, #4d7c0f 55%, #365314 100%)',
    bodyBg: 'linear-gradient(180deg, #f8feee 0%, #e7f6cd 100%)',
    border: '#4d7c0f',
    chipColor: '#ecfccb',
    chipBg: 'rgba(26, 46, 5, 0.72)',
    chipBorder: 'rgba(163, 230, 53, 0.65)',
  },
  mod: {
    headerBg: 'linear-gradient(90deg, #166534 0%, #15803d 55%, #14532d 100%)',
    bodyBg: 'linear-gradient(180deg, #f2fdf5 0%, #dcf5e3 100%)',
    border: '#15803d',
    chipColor: '#dcfce7',
    chipBg: 'rgba(5, 46, 22, 0.72)',
    chipBorder: 'rgba(74, 222, 128, 0.65)',
  },
  vip: {
    headerBg: 'linear-gradient(90deg, #9d174d 0%, #be185d 55%, #831843 100%)',
    bodyBg: 'linear-gradient(180deg, #fff5fa 0%, #f9e0ee 100%)',
    border: '#be185d',
    chipColor: '#fce7f3',
    chipBg: 'rgba(80, 7, 36, 0.72)',
    chipBorder: 'rgba(244, 114, 182, 0.65)',
  },
  sub: {
    headerBg: 'linear-gradient(90deg, #6b21a8 0%, #7e22ce 55%, #581c87 100%)',
    bodyBg: 'linear-gradient(180deg, #faf5ff 0%, #eee2fc 100%)',
    border: '#7e22ce',
    chipColor: '#f3e8ff',
    chipBg: 'rgba(59, 7, 100, 0.72)',
    chipBorder: 'rgba(192, 132, 252, 0.65)',
  },
  follower: {
    headerBg: 'linear-gradient(90deg, #155e75 0%, #0e7490 55%, #164e63 100%)',
    bodyBg: 'linear-gradient(180deg, #f0fbfe 0%, #daf1f7 100%)',
    border: '#0e7490',
    chipColor: '#cffafe',
    chipBg: 'rgba(8, 51, 68, 0.72)',
    chipBorder: 'rgba(34, 211, 238, 0.65)',
  },
  viewer: {
    headerBg: 'linear-gradient(90deg, #27272e 0%, #32323d 55%, #23232a 100%)',
    bodyBg: 'linear-gradient(180deg, #faf4e8 0%, #f0e6d2 100%)',
    border: '#524b44',
    chipColor: '#f4ece0',
    chipBg: 'rgba(20, 22, 30, 0.65)',
    chipBorder: 'rgba(235, 204, 148, 0.4)',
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
const roleTheme = computed(() => ROLE_THEMES[role.value]);

const announceStyle = computed(() =>
  props.message.isAnnouncement ? getAnnounceStyle(props.message.announceColor ?? 'blue') : null,
);

const cardStyle = computed(() => ({
  background: roleTheme.value.headerBg,
  borderColor: announceStyle.value ? announceStyle.value.borderColor : roleTheme.value.border,
}));

const bodyStyle = computed(() => ({
  background: roleTheme.value.bodyBg,
}));

const watchStreakSummary = computed(() => {
  const streak = props.message.watchStreak;
  if (!streak) return null;
  return `${streak.value} streams in a row · +${streak.reward} pts`;
});
</script>

<template>
  <!-- Гибрид: плотная цветная шапка роли + светлое непрозрачное тело в тон облачкам героев -->
  <li
    :style="cardStyle"
    :class="message.isHighlight && 'ring-2 ring-amber-300/85'"
    class="chat-card font-rubik overflow-hidden rounded-2xl border-[1.5px]"
  >
    <div class="flex items-center justify-between gap-2 px-2.5 py-1.5">
      <div class="flex min-w-0 items-center gap-2">
        <component
          :is="medal"
          class="size-8 shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
        />
        <span class="truncate text-[13px] leading-none font-semibold tracking-[0.06em] text-amber-50 uppercase">
          {{ rank.rankTitle }}
        </span>
      </div>
      <span
        v-if="role !== 'viewer'"
        class="shrink-0 rounded-md border px-2 py-1 text-[10px] leading-none font-semibold tracking-[0.07em] uppercase"
        :style="{
          color: roleTheme.chipColor,
          background: roleTheme.chipBg,
          borderColor: roleTheme.chipBorder,
        }"
      >
        {{ roleLabel }}
      </span>
    </div>

    <div
      :style="bodyStyle"
      class="rounded-t-[11px] px-3 py-2 text-[#181a22]"
    >
      <div class="flex min-w-0 items-center gap-1.5 leading-none">
        <span v-if="message.badges?.length" class="flex shrink-0 items-center gap-1">
          <img
            v-for="badge in message.badges"
            :key="badge"
            :src="badge"
            alt="badge"
            class="size-5 object-contain"
          />
        </span>
        <span
          :style="{ color: message.color }"
          class="truncate text-[15.5px] font-semibold"
        >
          {{ message.displayName }}
        </span>
      </div>

      <!-- Специальные метки (Announcement / Highlight / Watch Streak) выносим отдельно, не ломая строку ника -->
      <div
        v-if="message.isAnnouncement || message.isHighlight || message.watchStreak"
        class="mt-1.5 flex flex-wrap items-center gap-1.5 leading-none"
      >
        <span
          v-if="message.isAnnouncement"
          class="rounded border px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider text-[#181a22] uppercase"
          :style="{
            borderColor: announceStyle?.borderColor,
            background: announceStyle?.tint,
          }"
        >
          Announce
        </span>
        <span
          v-if="message.isHighlight"
          class="rounded border border-amber-500/50 bg-amber-200/80 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider text-amber-950 uppercase"
        >
          Highlight
        </span>
        <span
          v-if="message.watchStreak"
          class="rounded border border-amber-600/45 bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider text-amber-900 uppercase"
        >
          Streak
        </span>
      </div>

      <p
        v-if="watchStreakSummary"
        class="mt-1.5 text-xs leading-snug font-semibold text-amber-800"
      >
        {{ watchStreakSummary }}
      </p>

      <p
        v-if="message.text"
        class="mt-1 text-[15px] leading-snug font-medium wrap-break-word text-[#181a22]"
        :class="{ italic: message.watchStreak || message.isAction }"
      >
        <template v-for="(token, index) in tokens" :key="index">
          <span v-if="token.type === 'text'">{{ token.content }}</span>
          <span v-else-if="token.type === 'link'" class="text-sky-700 underline decoration-sky-700/40">{{ token.content }}</span>
          <TwitchEmote
            v-else
            :url="token.url"
            :name="token.name"
            :size="36"
          />
        </template>
      </p>
    </div>
  </li>
</template>

<style scoped>
.chat-card {
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.42);
}
</style>
