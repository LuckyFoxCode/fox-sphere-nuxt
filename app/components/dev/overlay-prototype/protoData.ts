// Throwaway prototype data for /dev/overlay-prototype — NOT production code.
// Question: "Which visual style should replace the current oatmeal/graphite sticker HUD on the stream overlay?"
import type { ChatRole } from '~/utils/chat/chatRoles';
import { getRankConfigByLevel } from '~/utils/chat/rankTitles';
import { buildHeroPortraitStyle } from '~/utils/heroPortrait';

export interface ProtoVariantMeta {
  key: 'hybrid' | 'current' | 'broadcast' | 'arcade' | 'ledger' | 'minimal';
  name: string;
  tagline: string;
  mood: string;
}

export const PROTO_VARIANTS: readonly ProtoVariantMeta[] = [
  {
    key: 'hybrid',
    name: 'Fox Glass (Гибрид)',
    tagline: 'Прозрачный чат с медалями и титулами · плеер Obsidian · медальон RPG',
    mood: 'Рекомендация: всё лучшее в одном',
  },
  {
    key: 'broadcast',
    name: 'Obsidian Glass',
    tagline: 'Киберспорт-студия · тонкое стекло · лисий акцент',
    mood: 'Дорого, взросло, современно',
  },
  {
    key: 'arcade',
    name: 'Neo-Arcade',
    tagline: 'Valorant / Persona · плоский контраст · без блюра',
    mood: 'Дерзко, игрово, энергично',
  },
  {
    key: 'ledger',
    name: 'RPG-хроника',
    tagline: 'Латунь и полночь · единый мир с героями и боссом',
    mood: 'Атмосферно, цельно, фэнтези',
  },
  {
    key: 'minimal',
    name: 'Airy Minimal',
    tagline: 'Без рамок и коробок · максимум места под игру и код',
    mood: 'Легко, воздушно, чисто',
  },
  {
    key: 'current',
    name: 'Овсяные наклейки',
    tagline: 'Текущий стиль из docs/DESIGN.md (для сравнения)',
    mood: 'Сейчас в продакшне',
  },
];

export type ProtoBackdropKey = 'ide' | 'bright-game' | 'dark-game' | 'checker';

export interface ProtoBackdropMeta {
  key: ProtoBackdropKey;
  label: string;
}

export const PROTO_BACKDROPS: readonly ProtoBackdropMeta[] = [
  { key: 'dark-game', label: 'Тёмная игра' },
  { key: 'bright-game', label: 'Яркая игра' },
  { key: 'ide', label: 'Код / IDE' },
  { key: 'checker', label: 'Прозрачность' },
];

export type ProtoAlertKind = 'raid' | 'follow' | 'sub' | 'chest';

export interface ProtoAlertMeta {
  key: ProtoAlertKind;
  label: string;
  eyebrow: string;
  title: string;
  detail: string;
  statValue: string;
  statUnit: string;
  chips: string[];
  paperClass: string;
  accentHex: string;
}

export const PROTO_ALERTS: Record<ProtoAlertKind, ProtoAlertMeta> = {
  raid: {
    key: 'raid',
    label: 'Рейд',
    eyebrow: 'RAID INCOMING',
    title: 'PixelFox_Dev',
    detail: 'залетел с командой на огонёк',
    statValue: '42',
    statUnit: 'viewers',
    chips: ['live coding', 'welcome!'],
    paperClass: 'bg-paper-cyan',
    accentHex: '#2dd4bf',
  },
  follow: {
    key: 'follow',
    label: 'Фоллоу',
    eyebrow: 'NEW FOLLOWER',
    title: 'Mika_Draws',
    detail: 'добро пожаловать в сферу',
    statValue: '',
    statUnit: '',
    chips: ['#1,284'],
    paperClass: 'bg-paper-red',
    accentHex: '#fb7185',
  },
  sub: {
    key: 'sub',
    label: 'Саб',
    eyebrow: 'TIER 1 SUB',
    title: 'KiraNight',
    detail: 'поддержка канала продолжается',
    statValue: '6',
    statUnit: 'months',
    chips: ['streak'],
    paperClass: 'bg-paper-purple',
    accentHex: '#c084fc',
  },
  chest: {
    key: 'chest',
    label: 'Сундук',
    eyebrow: 'BANK DEPOSIT',
    title: 'Alex_Coder',
    detail: 'выловил редкий сундук',
    statValue: '+450',
    statUnit: 'coins',
    chips: ['золотой улов'],
    paperClass: 'bg-paper-amber',
    accentHex: '#fbbf24',
  },
};

export interface ProtoChatMessage {
  id: string;
  displayName: string;
  color: string;
  role: ChatRole;
  level: number;
  text: string;
  isBroadcaster?: boolean;
  isBot?: boolean;
  isHighlight?: boolean;
  isAnnouncement?: boolean;
  timestamp: string;
}

export const PROTO_CHAT_MESSAGES: readonly ProtoChatMessage[] = [
  {
    id: 'm1',
    displayName: 'Nika_Rust',
    color: '#60a5fa',
    role: 'viewer',
    level: 14,
    text: 'Всем привет! Какой план на сегодняшний стрим?',
    timestamp: '19:14',
  },
  {
    id: 'm2',
    displayName: 'FoxBot',
    color: '#a3e635',
    role: 'bot',
    level: 1,
    isBot: true,
    text: 'В банке уже 14 850 монет. Пробуй удачу через !spin',
    timestamp: '19:15',
  },
  {
    id: 'm3',
    displayName: 'Artem_UI',
    color: '#f472b6',
    role: 'vip',
    level: 52,
    text: 'Давайте решим наконец, какой оверлей ставим на постоянку 🔥',
    timestamp: '19:15',
  },
  {
    id: 'm4',
    displayName: 'KiraNight',
    color: '#c084fc',
    role: 'sub',
    level: 73,
    isHighlight: true,
    text: 'Если честно, с героями и боссом можно сделать прям стиль пушка!',
    timestamp: '19:16',
  },
  {
    id: 'm5',
    displayName: 'luckyfoxcode',
    color: '#fb923c',
    role: 'broadcaster',
    level: 99,
    isBroadcaster: true,
    text: 'Смотрим 5 разных концептов прямо поверх сцены 👀',
    timestamp: '19:16',
  },
];

export const PROTO_STREAM = {
  level: 42,
  newXp: 1480,
  maxXp: 2000,
  percent: 74,
  xpCells: 24,
  bank: 14850,
  boostMultiplier: 2,
  boostTime: '18:42',
  timerTitle: 'Код и чай',
  timerDigits: ['0', '9', ':', '4', '5'],
  bossCountdown: '12:30',
};

export const PROTO_MUSIC = {
  title: 'Midnight Synth Drive',
  artist: 'Lofi Fox Ensemble',
  source: 'ЗАКАЗ @KiraNight',
  isRequest: true,
  isPlaying: true,
  elapsed: '01:54',
  duration: '03:42',
  ratio: 0.51,
  queueCount: 3,
  clock: '19:16',
};

export interface ProtoHero {
  id: string;
  heroId: 'assassin' | 'robber' | 'thug';
  displayName: string;
  color: string;
  role: ChatRole;
  level: number;
  isBroadcaster?: boolean;
  message?: string;
  leftPx: number;
}

export const PROTO_HEROES: readonly ProtoHero[] = [
  {
    id: 'h1',
    heroId: 'thug',
    displayName: 'KiraNight',
    color: '#c084fc',
    role: 'sub',
    level: 73,
    leftPx: 620,
    message: '!boss готов к рейду?',
  },
  {
    id: 'h2',
    heroId: 'assassin',
    displayName: 'luckyfoxcode',
    color: '#fb923c',
    role: 'broadcaster',
    level: 99,
    isBroadcaster: true,
    leftPx: 1120,
  },
  {
    id: 'h3',
    heroId: 'robber',
    displayName: 'Artem_UI',
    color: '#f472b6',
    role: 'vip',
    level: 52,
    leftPx: 1520,
  },
];

export const ROLE_META: Record<ChatRole, { label: string; color: string; softBg: string }> = {
  broadcaster: { label: 'STREAMER', color: '#fb7185', softBg: 'rgba(251,113,133,0.16)' },
  bot: { label: 'BOT', color: '#a3e635', softBg: 'rgba(163,230,53,0.16)' },
  mod: { label: 'MOD', color: '#4ade80', softBg: 'rgba(74,222,128,0.16)' },
  vip: { label: 'VIP', color: '#f472b6', softBg: 'rgba(244,114,182,0.16)' },
  sub: { label: 'SUB', color: '#c084fc', softBg: 'rgba(192,132,252,0.16)' },
  follower: { label: 'FOLLOWER', color: '#22d3ee', softBg: 'rgba(34,211,238,0.14)' },
  viewer: { label: 'VIEWER', color: '#60a5fa', softBg: 'rgba(96,165,250,0.14)' },
};

export const getProtoRankTitle = (level: number, isBroadcaster?: boolean, isBot?: boolean) =>
  getRankConfigByLevel(level, isBroadcaster, isBot).rankTitle;

export const getProtoPortrait = (heroId: string) => buildHeroPortraitStyle(heroId);
