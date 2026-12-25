<script setup lang="ts">
import type { ChatMessagePayload } from '#shared/events';
import type { ActiveSeason } from '#shared/seasons';
import { getAnnounceStyle } from '~/utils/chat/announcementColors';
import { type ChatRole, CHAT_ROLE_STYLES, resolveChatRole } from '~/utils/chat/chatRoles';
import { ensureReadableNickColor } from '~/utils/chat/nickColor';
import { parseTwitchEmotes } from '~/utils/chat/parseTwitchEmotes';
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';
import { CHAT_MESSAGE_TTL_MS } from '~/stores/chat';

const props = defineProps<{
  message: ChatMessagePayload;
  /** Переопределение сезонной темы для превью (/dev/seasons); без пропа берётся активная тема */
  season?: ActiveSeason | null;
}>();

const seasons = useSeasons();
const activeSeason = computed<ActiveSeason | null>(() =>
  props.season !== undefined ? props.season : seasons.primary(),
);

interface RoleTheme {
  accent: string;
  tint: string;
  chipColor: string;
  chipBg: string;
  chipBorder: string;
}

// Приглушённые бархатные акценты ролей: читаемо, благородно и в одном языке с Fox Glass
const ROLE_THEMES: Record<ChatRole, RoleTheme> = {
  broadcaster: {
    accent: '#e15b76',
    tint: 'rgba(159, 18, 57, 0.24)',
    chipColor: '#fecdd3',
    chipBg: 'rgba(136, 19, 55, 0.55)',
    chipBorder: 'rgba(251, 113, 133, 0.42)',
  },
  bot: {
    accent: '#a3cf5a',
    tint: 'rgba(77, 124, 15, 0.2)',
    chipColor: '#d9f99d',
    chipBg: 'rgba(54, 83, 20, 0.52)',
    chipBorder: 'rgba(163, 230, 53, 0.38)',
  },
  mod: {
    accent: '#4ec986',
    tint: 'rgba(21, 128, 61, 0.22)',
    chipColor: '#bbf7d0',
    chipBg: 'rgba(20, 83, 45, 0.55)',
    chipBorder: 'rgba(74, 222, 128, 0.38)',
  },
  vip: {
    accent: '#e879b4',
    tint: 'rgba(157, 23, 77, 0.22)',
    chipColor: '#fbcfe8',
    chipBg: 'rgba(131, 24, 67, 0.55)',
    chipBorder: 'rgba(244, 114, 182, 0.38)',
  },
  sub: {
    accent: '#b689f2',
    tint: 'rgba(107, 33, 168, 0.22)',
    chipColor: '#e9d5ff',
    chipBg: 'rgba(88, 28, 135, 0.55)',
    chipBorder: 'rgba(192, 132, 252, 0.38)',
  },
  follower: {
    accent: '#47bfd4',
    tint: 'rgba(14, 116, 144, 0.2)',
    chipColor: '#cffafe',
    chipBg: 'rgba(22, 78, 99, 0.52)',
    chipBorder: 'rgba(34, 211, 238, 0.34)',
  },
  viewer: {
    accent: 'rgba(235, 204, 148, 0.42)',
    tint: 'rgba(255, 245, 224, 0.04)',
    chipColor: '#f4ece0',
    chipBg: 'rgba(20, 22, 30, 0.6)',
    chipBorder: 'rgba(235, 204, 148, 0.28)',
  },
};

const tokens = computed(() => parseTwitchEmotes(props.message.text, props.message.emotes));
const nickColor = computed(() => ensureReadableNickColor(props.message.color));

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

const accentColor = computed(() => (announceStyle.value ? announceStyle.value.borderColor : roleTheme.value.accent));
const isSpecial = computed(() => Boolean(props.message.isHighlight || props.message.isAnnouncement || props.message.watchStreak));
const isElevatedRole = computed(() => role.value === 'broadcaster' || role.value === 'mod' || role.value === 'vip');
const showTtlBar = computed(() => Boolean(props.message.isHighlight || props.message.isAnnouncement));

const cardStyle = computed(() => ({
  borderColor: announceStyle.value
    ? announceStyle.value.borderColor
    : props.message.isHighlight
      ? 'rgba(235, 204, 148, 0.58)'
      : undefined,
  background: `linear-gradient(110deg, ${roleTheme.value.tint} 0%, rgba(20, 23, 33, 0.94) 44%, rgba(12, 14, 21, 0.95) 100%)`,
  '--chat-accent': accentColor.value,
  '--chat-ttl': `${CHAT_MESSAGE_TTL_MS}ms`,
  '--sheen-delay': '220ms',
}));

const watchStreakSummary = computed(() => {
  const streak = props.message.watchStreak;
  if (!streak) return null;
  return `${streak.value} streams in a row · +${streak.reward} pts`;
});
</script>

<template>
  <li
    :style="cardStyle"
    :class="[
      message.isHighlight && 'ring-1 ring-amber-200/50',
      isSpecial && 'fox-sheen chat-special',
      activeSeason && `chat-season-${activeSeason.id}`,
      activeSeason?.intensity === 'full' && 'chat-season-full',
      activeSeason && isSpecial && (activeSeason.id === 'christmas' && activeSeason.intensity === 'full' ? 'pt-[22px]' : 'pt-4'),
    ]"
    class="chat-card font-rubik relative overflow-hidden rounded-xl border border-white/12 py-2 pr-3 pl-3.5"
  >
    <!-- Праздничный верхний декор на особых сообщениях (Highlight / Announcement / Watch Streak) -->
    <SeasonAccentCap
      v-if="activeSeason && isSpecial"
      :season="activeSeason.id"
      :intensity="activeSeason.intensity"
      variant="chat-special"
    />

    <!-- Сдержанный статичный сезонный декор на обычных сообщениях (0 анимаций, 60 FPS в OBS) -->
    <template v-else-if="activeSeason">
      <svg
        v-if="activeSeason.id === 'christmas'"
        aria-hidden="true"
        viewBox="0 0 240 10"
        preserveAspectRatio="none"
        class="pointer-events-none absolute inset-x-0 top-0 h-[7px] w-full"
      >
        <path
          d="M0 0 L240 0 L240 2.5 Q 204 7.5 166 3.2 Q 130 0.5 92 4.8 Q 56 7.8 24 3.4 Q 10 1.6 0 4.2 Z"
          fill="#e8f3fc"
          :fill-opacity="activeSeason.intensity === 'full' ? 0.42 : 0.26"
        />
      </svg>
      <span
        v-else
        aria-hidden="true"
        class="chat-season-rim"
      />
      <!-- Маленький статичный сезонный символ в правом верхнем углу -->
      <svg
        v-if="activeSeason.id === 'christmas'"
        aria-hidden="true"
        width="13"
        height="13"
        viewBox="-12 -12 24 24"
        class="pointer-events-none absolute top-1.5 right-2 opacity-40"
      >
        <g stroke="#e6f2fc" stroke-width="1.5" stroke-linecap="round" fill="none">
          <g v-for="angle in [0, 60, 120]" :key="angle" :transform="`rotate(${angle})`">
            <line x1="0" y1="-9.5" x2="0" y2="9.5" />
            <polyline points="-2.5,-6.5 0,-4.2 2.5,-6.5" />
            <polyline points="-2.5,6.5 0,4.2 2.5,6.5" />
          </g>
        </g>
      </svg>
      <svg
        v-else-if="activeSeason.id === 'valentine'"
        aria-hidden="true"
        width="11"
        height="11"
        viewBox="-9 -9 18 18"
        class="pointer-events-none absolute top-1.5 right-2 opacity-45"
      >
        <path
          d="M0 6.5 C-4.5 2.8 -8 -0.4 -8 -3.6 C-8 -6.4 -5.8 -8.2 -3.4 -8.2 C-1.6 -8.2 -0.4 -7.2 0 -6 C0.4 -7.2 1.6 -8.2 3.4 -8.2 C5.8 -8.2 8 -6.4 8 -3.6 C8 -0.4 4.5 2.8 0 6.5 Z"
          fill="#e879a8"
        />
      </svg>
      <svg
        v-else-if="activeSeason.id === 'affiliate' || activeSeason.id === 'birthday'"
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="-7 -7 14 14"
        class="pointer-events-none absolute top-1.5 right-2 opacity-50"
      >
        <path d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z" fill="#f5d996" />
      </svg>
    </template>

    <!-- Левая акцентная грань: раскрывается по вертикали при входе карточки -->
    <span
      aria-hidden="true"
      class="chat-accent"
      :class="(isElevatedRole || isSpecial) && 'chat-accent-flare'"
    />

    <!-- Верхняя строка: медаль, ник, титул ранга и чип роли -->
    <div class="chat-header-line flex min-w-0 items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-1.5 leading-none">
        <component
          :is="medal"
          class="chat-medal size-7 shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
        />
        <span v-if="message.badges?.length" class="flex shrink-0 items-center gap-1">
          <img
            v-for="badge in message.badges"
            :key="badge"
            :src="badge"
            alt="badge"
            class="size-4.5 object-contain"
          />
        </span>
        <span
          :style="{ color: nickColor }"
          class="fox-text-shadow truncate text-[15px] font-semibold"
        >
          {{ message.displayName }}
        </span>
      </div>

      <div class="flex shrink-0 items-center gap-1.5">
        <span
          class="hidden max-w-28 truncate bg-clip-text text-[10.5px] leading-none font-semibold tracking-[0.06em] text-transparent uppercase sm:inline"
          :style="{ backgroundImage: rank.gradient }"
        >
          {{ rank.rankTitle }}
        </span>
        <span
          v-if="role !== 'viewer'"
          class="shrink-0 rounded border px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-[0.07em] uppercase"
          :style="{
            color: roleTheme.chipColor,
            background: roleTheme.chipBg,
            borderColor: roleTheme.chipBorder,
          }"
        >
          {{ roleLabel }}
        </span>
      </div>
    </div>

    <!-- Специальные метки (Announcement / Highlight / Watch Streak) -->
    <div
      v-if="message.isAnnouncement || message.isHighlight || message.watchStreak"
      class="mt-1.5 flex flex-wrap items-center gap-1.5 leading-none"
    >
      <span
        v-if="message.isAnnouncement"
        class="rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white uppercase"
        :style="{
          borderColor: announceStyle?.borderColor,
          background: 'rgba(255, 255, 255, 0.08)',
        }"
      >
        Announce
      </span>
      <span
        v-if="message.isHighlight"
        class="rounded border border-amber-200/45 bg-amber-200/14 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-glass-brass-text uppercase"
      >
        Highlight
      </span>
      <span
        v-if="message.watchStreak"
        class="rounded border border-amber-300/40 bg-amber-300/12 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-glass-brass-soft uppercase"
      >
        Streak
      </span>
    </div>

    <p
      v-if="watchStreakSummary"
      class="mt-1 text-xs leading-snug font-semibold text-glass-brass-soft"
    >
      {{ watchStreakSummary }}
    </p>

    <p
      v-if="message.text"
      class="chat-body fox-text-shadow mt-1 pl-8.5 text-[15px] leading-snug font-normal wrap-break-word text-[#f3f4f8]"
      :class="{ italic: message.watchStreak || message.isAction }"
    >
      <template v-for="(token, index) in tokens" :key="index">
        <span v-if="token.type === 'text'">{{ token.content }}</span>
        <span v-else-if="token.type === 'link'" class="text-sky-300 underline decoration-sky-300/45">{{ token.content }}</span>
        <TwitchEmote
          v-else
          :url="token.url"
          :name="token.name"
          :size="36"
        />
      </template>
    </p>

    <!-- Тонкий индикатор оставшегося времени только у важных сообщений (Highlight / Announcement) -->
    <span
      v-if="showTtlBar"
      aria-hidden="true"
      class="chat-ttl-bar"
    />
  </li>
</template>

<style scoped>
.chat-card {
  box-shadow:
    inset 0 1px 0 rgba(255, 246, 228, 0.08),
    0 0 0 1px rgba(0, 0, 0, 0.65),
    0 8px 20px rgba(0, 0, 0, 0.44);
}

/* Сдержанный сезонный вайб на обычных сообщениях: только статичная верхняя кромка без анимаций */
.chat-season-rim {
  position: absolute;
  inset: 0 0 auto 0;
  height: 2px;
  pointer-events: none;
  opacity: 0.72;
}
.chat-season-full .chat-season-rim {
  height: 2.5px;
  opacity: 0.94;
}

.chat-season-christmas {
  border-top-color: rgba(218, 236, 250, 0.34);
}
.chat-season-christmas .chat-season-rim {
  background: linear-gradient(
    90deg,
    rgba(232, 244, 255, 0.14) 0%,
    rgba(232, 244, 255, 0.72) 24%,
    rgba(202, 224, 244, 0.38) 54%,
    rgba(236, 246, 255, 0.68) 82%,
    rgba(232, 244, 255, 0.12) 100%
  );
}

.chat-season-valentine {
  border-top-color: rgba(232, 121, 168, 0.34);
}
.chat-season-valentine .chat-season-rim {
  background: linear-gradient(
    90deg,
    rgba(232, 121, 168, 0.08) 0%,
    rgba(244, 152, 192, 0.62) 48%,
    rgba(232, 121, 168, 0.08) 100%
  );
}

.chat-season-affiliate {
  border-top-color: rgba(235, 204, 148, 0.36);
}
.chat-season-affiliate .chat-season-rim {
  background: linear-gradient(
    90deg,
    rgba(235, 204, 148, 0.1) 0%,
    rgba(245, 218, 162, 0.66) 50%,
    rgba(235, 204, 148, 0.1) 100%
  );
}

.chat-season-birthday {
  border-top-color: rgba(242, 208, 138, 0.36);
}
.chat-season-birthday .chat-season-rim {
  background: linear-gradient(
    90deg,
    rgba(230, 181, 102, 0.15) 0%,
    rgba(232, 121, 168, 0.52) 38%,
    rgba(245, 218, 162, 0.68) 68%,
    rgba(120, 184, 164, 0.28) 100%
  );
}

.chat-special {
  animation: chat-special-settle 380ms var(--glass-ease-out) both;
}

.chat-accent {
  position: absolute;
  inset: 0 auto 0 0;
  width: 3px;
  background: var(--chat-accent);
  transform-origin: center;
  animation: chat-accent-draw 300ms var(--glass-ease-out) 55ms both;
}

.chat-accent-flare {
  animation:
    chat-accent-draw 300ms var(--glass-ease-out) 55ms both,
    chat-accent-flare 700ms var(--glass-ease-out) 120ms both;
}

.chat-header-line {
  animation: chat-rise-sm 280ms var(--glass-ease-out) 45ms both;
}

.chat-medal {
  animation: chat-medal-in 300ms var(--glass-ease-out) 60ms both;
}

.chat-body {
  animation: chat-rise-md 300ms var(--glass-ease-out) 80ms both;
}

.chat-body :deep(.fox-emote-pop) {
  animation: chat-emote-in 280ms cubic-bezier(0.34, 1.4, 0.64, 1) 105ms both;
}

.chat-ttl-bar {
  position: absolute;
  inset: auto 0 0 0;
  height: 1.5px;
  background: var(--chat-accent);
  opacity: 0.62;
  transform-origin: left center;
  pointer-events: none;
  animation: chat-ttl-shrink var(--chat-ttl, 18000ms) linear forwards;
}

@keyframes chat-special-settle {
  0% {
    scale: 1.014;
  }
  100% {
    scale: 1;
  }
}

@keyframes chat-accent-draw {
  from {
    transform: scaleY(0);
    opacity: 0;
  }
  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@keyframes chat-accent-flare {
  0% {
    filter: brightness(1.75);
  }
  100% {
    filter: brightness(1);
  }
}

@keyframes chat-rise-sm {
  from {
    opacity: 0;
    transform: translate3d(0, 4px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes chat-rise-md {
  from {
    opacity: 0;
    transform: translate3d(0, 5px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes chat-medal-in {
  from {
    opacity: 0;
    transform: scale(0.84);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes chat-emote-in {
  from {
    transform: scale(0.86);
  }
  to {
    transform: scale(1);
  }
}

@keyframes chat-ttl-shrink {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .chat-special,
  .chat-accent,
  .chat-accent-flare,
  .chat-header-line,
  .chat-medal,
  .chat-body,
  .chat-body :deep(.fox-emote-pop),
  .chat-ttl-bar {
    animation: none !important;
  }
  .chat-ttl-bar {
    display: none;
  }
}
</style>
