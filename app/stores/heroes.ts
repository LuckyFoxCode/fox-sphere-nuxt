import { defineStore } from 'pinia';
import { findMentionedUserIds } from '#shared/campfire';
import { visitHero } from '~/utils/heroLane';
import type { ChatMessagePayload, HeroChangedPayload } from '#shared/events';

// Зритель на полосе героев: данные для подписи над спрайтом и пузырь с его последним сообщением
export type ActiveHero = {
  userId: string;
  // Логин Twitch (строчными): по нему и по displayName находят адресата @упоминания
  username: string;
  heroId: string;
  displayName: string;
  color: string;
  lvl: number;
  isBroadcaster: boolean;
  isBot: boolean;
  isMod: boolean;
  isVip: boolean;
  isSubscriber: boolean;
  isFounder: boolean;
  isFollower: boolean;
  message?: string;
  emotes?: Record<string, string[]>;
};

// Как в старом fox-sphere: герой стоит на полосе 5 минут после последнего сообщения, пузырь — 8 секунд
export const HERO_TTL_MS = 5 * 60 * 1000;
export const HERO_MESSAGE_TTL_MS = 8000;

export const useHeroesStore = defineStore('heroes', () => {
  const heroes = ref(new Map<string, ActiveHero>());
  // Таймеры вне реактивного состояния и по userId: таймер, захвативший сырой объект, писал бы мимо
  // реактивного прокси, и пузырь не пропал бы. Поэтому в колбэке запись берётся из Map заново.
  // Когда в чате писали в последний раз: костёр зовёт греться, пока чат молчит
  const lastMessageAt = ref(Date.now());
  const ttlTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const messageTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const remove = (userId: string) => {
    clearTimeout(ttlTimers.get(userId));
    clearTimeout(messageTimers.get(userId));
    ttlTimers.delete(userId);
    messageTimers.delete(userId);
    heroes.value.delete(userId);
  };

  const onMessage = (payload: ChatMessagePayload) => {
    // Без героя (сообщения бота, старые клиенты) на полосе делать нечего
    if (!payload.hero) return;
    const { userId } = payload;

    const fields = {
      username: payload.username,
      heroId: payload.hero.heroId,
      displayName: payload.displayName,
      color: payload.color,
      lvl: payload.userLvl,
      isBroadcaster: payload.isBroadcaster,
      isBot: payload.isBot,
      isMod: payload.isMod,
      isVip: payload.isVip || payload.isPermanentVip,
      isSubscriber: payload.isSubscriber,
      isFounder: payload.isFounder,
      isFollower: payload.isFollower,
    };
    const existing = heroes.value.get(userId);
    if (existing) Object.assign(existing, fields);
    else heroes.value.set(userId, { userId, ...fields });

    clearTimeout(ttlTimers.get(userId));
    ttlTimers.set(userId, setTimeout(() => remove(userId), HERO_TTL_MS));

    const entry = heroes.value.get(userId);
    if (!entry) return;
    lastMessageAt.value = Date.now();
    showMessage(userId, payload.text, payload.emotes);

    // @ник другого героя на полосе: автор подходит к нему (сцена сама решает, включён ли костёр)
    const mentioned = findMentionedUserIds(payload.text, userId, [...heroes.value.values()]);
    if (mentioned[0]) {
      const target = mentioned[0];
      // После отрисовки: у только что появившегося автора спрайт готов лишь к концу кадра
      void nextTick(() => visitHero(userId, target));
    }
  };

  // Пузырь над героем на 8 секунд; им же говорит и костёр (реплика-зов)
  const showMessage = (userId: string, text: string, emotes: Record<string, string[]> = {}) => {
    const entry = heroes.value.get(userId);
    if (!entry) return;
    entry.message = text;
    entry.emotes = emotes;
    clearTimeout(messageTimers.get(userId));
    messageTimers.set(
      userId,
      setTimeout(() => {
        const expiring = heroes.value.get(userId);
        if (!expiring) return;
        expiring.message = undefined;
        expiring.emotes = undefined;
      }, HERO_MESSAGE_TTL_MS),
    );
  };

  // `!use`: зритель уже на полосе — меняем спрайт сразу. Если его там нет, он получит нового героя
  // со следующим сообщением: бот уже отдаёт его в `hero`.
  const onHeroChanged = (payload: HeroChangedPayload) => {
    const entry = heroes.value.get(payload.userId);
    if (entry) entry.heroId = payload.heroId;
  };

  const list = computed(() => [...heroes.value.values()]);

  return { list, lastMessageAt, onMessage, onHeroChanged, showMessage };
});
