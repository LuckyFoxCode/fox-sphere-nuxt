// Shared formatting helpers and preview mock data for stream scenes (Starting, BRB, Chatting, Ending, Secrets).
import type { ChatMessagePayload, CounterPayload, FollowGoalPayload, StreamStatePayload, TaskPayload, TimerColor } from '#shared/events';
import type { MusicNowPlaying } from '#shared/music';
import type { PublicViewer } from '#shared/viewerSite';

export interface SceneCameraHole {
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number;
}

/** Inline SVG mask style that cuts a rounded transparent window out of a 1920×1080 layer (OBS webcam slot). */
export const buildCameraHoleMask = (hole?: SceneCameraHole): Record<string, string> | undefined => {
  if (!hole) return undefined;
  const radius = hole.radius ?? 16;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">` +
    `<rect width="1920" height="1080" fill="white"/>` +
    `<rect x="${hole.x}" y="${hole.y}" width="${hole.width}" height="${hole.height}" rx="${radius}" ry="${radius}" fill="black"/>` +
    `</svg>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  return {
    WebkitMaskImage: url,
    maskImage: url,
    WebkitMaskSize: '1920px 1080px',
    maskSize: '1920px 1080px',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  };
};

export const formatSceneTimer = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = String(safe % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${String(minutes).padStart(2, '0')}:${seconds}`;
};

export const SCENE_TIMER_DOT: Record<TimerColor, string> = {
  amber: 'bg-amber-300',
  blue: 'bg-sky-300',
  cyan: 'bg-teal-300',
  purple: 'bg-purple-300',
  red: 'bg-rose-300',
  rose: 'bg-pink-300',
};

export interface ScenePreviewHero {
  userId: string;
  heroId: string;
  displayName: string;
  color: string;
  leftPx: number;
}

export interface ScenePreviewData {
  messages: ChatMessagePayload[];
  music: MusicNowPlaying;
  bank: number;
  timerSeconds: number;
  timerTitle: string;
  stream: StreamStatePayload;
  followGoal: NonNullable<FollowGoalPayload>;
  task: NonNullable<TaskPayload>;
  counter: NonNullable<CounterPayload>;
  heroes: ScenePreviewHero[];
  topViewers: PublicViewer[];
}

const makeMessage = (
  partial: Partial<ChatMessagePayload> &
    Pick<ChatMessagePayload, 'id' | 'userId' | 'username' | 'displayName' | 'color' | 'text' | 'userLvl'>,
): ChatMessagePayload => ({
  badges: [],
  emotes: {},
  timestamp: Date.now(),
  isMod: false,
  isFollower: true,
  isFounder: false,
  isSubscriber: false,
  isVip: false,
  isPermanentVip: false,
  isBroadcaster: false,
  isBot: false,
  isHighlight: false,
  isAction: false,
  ...partial,
});

export const createScenePreviewData = (): ScenePreviewData => ({
  bank: 2450,
  timerSeconds: 298,
  timerTitle: 'Starting soon',
  stream: {
    lvl: 24,
    startXp: 46_000,
    newXp: 47_840,
    maxXp: 49_000,
  },
  followGoal: {
    id: 'preview-goal',
    description: 'Followers',
    currentAmount: 412,
    targetAmount: 500,
    achieved: false,
  },
  task: {
    items: [
      { id: 't1', title: 'Fox Glass framing', done: true },
      { id: 't2', title: 'Build focus checklist', done: false },
      { id: 't3', title: 'Test in OBS', done: false },
    ],
    updatedAt: Date.now(),
  },
  counter: {
    label: 'Bugs fixed',
    value: 7,
    updatedAt: Date.now(),
  },
  music: {
    playId: 'preview-track',
    videoId: 'jfKfPfyJRdk',
    title: 'Midnight Code Session (Lo-Fi Beats)',
    channelTitle: 'Fox Radio',
    channelId: 'preview-channel',
    thumbnail: '',
    durationSec: 214,
    startedAt: Date.now() - 86_000,
    pausedAtSec: null,
    isPlaying: true,
    source: 'request',
    requestedBy: 'KiraNight',
    playlistTitle: 'Night Coding',
    queueItemId: null,
  },
  messages: [
    makeMessage({
      id: 'p1',
      userId: 'u1',
      username: 'luckyfoxcode',
      displayName: 'luckyfoxcode',
      color: '#f5c77e',
      userLvl: 100,
      isBroadcaster: true,
      text: 'Tea is ready, scenes are switching live in a minute!',
    }),
    makeMessage({
      id: 'p2',
      userId: 'u2',
      username: 'kiranight',
      displayName: 'KiraNight',
      color: '#c084fc',
      userLvl: 73,
      isSubscriber: true,
      isHighlight: true,
      text: 'Love the new Fox Glass framing. Ready for tonight!',
    }),
    makeMessage({
      id: 'p3',
      userId: 'u3',
      username: 'artem_ui',
      displayName: 'Artem_UI',
      color: '#f472b6',
      userLvl: 52,
      isVip: true,
      text: 'Good evening everyone! Who is spinning the roulette first?',
    }),
    makeMessage({
      id: 'p4',
      userId: 'u4',
      username: 'pixelfox_dev',
      displayName: 'PixelFox_Dev',
      color: '#2dd4bf',
      userLvl: 39,
      text: '!spin',
    }),
    makeMessage({
      id: 'p5',
      userId: 'u5',
      username: 'foxbot',
      displayName: 'FoxSphereBot',
      color: '#bef264',
      userLvl: 1,
      isBot: true,
      text: 'PixelFox_Dev spun the wheel and added 120 coins to the bank!',
    }),
  ],
  heroes: [
    { userId: 'h1', heroId: 'assassin', displayName: 'PixelFox_Dev', color: '#2dd4bf', leftPx: 260 },
    { userId: 'h2', heroId: 'robber', displayName: 'Artem_UI', color: '#f472b6', leftPx: 540 },
    { userId: 'h3', heroId: 'thug', displayName: 'KiraNight', color: '#c084fc', leftPx: 840 },
  ],
  topViewers: [
    {
      username: 'KiraNight',
      lvl: 73,
      xp: 84_210,
      coins: 5_120,
      isStreamer: false,
      isBot: false,
      isMod: false,
      isSubscriber: true,
      isFounder: true,
      isPermanentVip: false,
      isLuckyVip: false,
      hasTicket: true,
      isFollower: null,
    },
    {
      username: 'Artem_UI',
      lvl: 52,
      xp: 51_430,
      coins: 3_400,
      isStreamer: false,
      isBot: false,
      isMod: true,
      isSubscriber: true,
      isFounder: false,
      isPermanentVip: true,
      isLuckyVip: false,
      hasTicket: false,
      isFollower: null,
    },
    {
      username: 'PixelFox_Dev',
      lvl: 39,
      xp: 31_880,
      coins: 1_950,
      isStreamer: false,
      isBot: false,
      isMod: false,
      isSubscriber: false,
      isFounder: false,
      isPermanentVip: false,
      isLuckyVip: false,
      hasTicket: false,
      isFollower: null,
    },
  ],
});
