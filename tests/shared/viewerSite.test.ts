import { describe, expect, it } from 'vitest';
import {
  avatarLetter,
  findViewerByName,
  HIDDEN_VIEWER_NAME,
  publicTextCommands,
  safeAvatarUrl,
  siteLinkFor,
  OFFLINE_STREAM,
  toPublicStream,
  toPublicTop,
  toPublicViewer,
} from '../../shared/viewerSite';

describe('safeAvatarUrl', () => {
  it('пропускает https-адрес с CDN Twitch', () => {
    const url = 'https://static-cdn.jtvnw.net/jtv_user_pictures/abc-profile_image-300x300.png';
    expect(safeAvatarUrl(url)).toBe(url);
  });

  it.each([
    ['чужой хост', 'https://evil.example/a.png'],
    ['хост с похожим хвостом', 'https://jtvnw.net.evil.example/a.png'],
    ['http', 'http://static-cdn.jtvnw.net/a.png'],
    ['не адрес', 'not a url'],
    ['javascript', 'javascript:alert(1)'],
  ])('отклоняет: %s', (_name, value) => {
    expect(safeAvatarUrl(value)).toBe('');
  });

  it('отклоняет не строку', () => {
    expect(safeAvatarUrl(undefined)).toBe('');
    expect(safeAvatarUrl(42)).toBe('');
  });
});

describe('avatarLetter', () => {
  it('берёт первую букву заглавной', () => {
    expect(avatarLetter('luckyfoxcode')).toBe('L');
    expect(avatarLetter('  ярик')).toBe('Я');
  });
  it('для пустого имени даёт «?»', () => {
    expect(avatarLetter('')).toBe('?');
  });
});

describe('publicTextCommands', () => {
  const command = {
    name: 'gh',
    aliases: ['github'],
    cooldownMs: 30_000,
    scope: 'global' as const,
    enabled: true,
    mixed: false,
    responses: { en: ['secret en'], uk: ['secret uk'], ru: ['secret ru'] },
  };

  it('отдаёт только имя и алиасы включённых команд', () => {
    const result = publicTextCommands([command, { ...command, name: 'off', enabled: false }]);
    expect(result).toEqual([{ name: 'gh', aliases: ['github'] }]);
    expect(Object.keys(result[0]!).sort()).toEqual(['aliases', 'name']);
    expect(JSON.stringify(result)).not.toContain('secret');
  });
});

describe('siteLinkFor', () => {
  it('переводит ссылку на команды в публичный раздел', () => {
    expect(siteLinkFor('/admin/commands?q=%D0%A0')).toBe('/commands?q=%D0%A0');
  });
  it('убирает ссылки в админку', () => {
    expect(siteLinkFor('/admin')).toBeNull();
    expect(siteLinkFor('/admin/viewers')).toBeNull();
  });
  it('остальное не трогает', () => {
    expect(siteLinkFor('/heroes')).toBe('/heroes');
  });
});

describe('toPublicViewer', () => {
  const row = {
    twitchId: '42',
    username: 'Fox',
    lvl: 3,
    xp: 120,
    coins: 55,
    isMod: false,
    isSubscriber: true,
    isFounder: false,
    isPermanentVip: false,
    isLuckyVip: false,
    hasTicket: true,
    secretToken: 'x',
  };

  it('отдаёт только перечисленные поля и не показывает twitchId', () => {
    const result = toPublicViewer(row, '1', '2');
    expect(Object.keys(result).sort()).toEqual(
      [
        'coins', 'hasTicket', 'isBot', 'isFollower', 'isFounder', 'isLuckyVip', 'isMod', 'isPermanentVip',
        'isStreamer', 'isSubscriber', 'lvl', 'username', 'xp',
      ].sort(),
    );
    expect(JSON.stringify(result)).not.toContain('42');
    expect(JSON.stringify(result)).not.toContain('secretToken');
  });

  it('узнаёт стримера и бота', () => {
    expect(toPublicViewer(row, '42', '2').isStreamer).toBe(true);
    expect(toPublicViewer(row, '1', '42').isBot).toBe(true);
    // бот и стример — один аккаунт: это стример
    expect(toPublicViewer(row, '42', '42').isBot).toBe(false);
  });
});

describe('toPublicTop', () => {
  it('прячет ник скрытого зрителя', () => {
    const result = toPublicTop(
      [
        { viewerId: 1, username: 'open', amount: 10 },
        { viewerId: 2, username: 'secret', amount: 5 },
      ],
      new Set([2]),
    );
    expect(result).toEqual([
      { username: 'open', hidden: false, amount: 10 },
      { username: HIDDEN_VIEWER_NAME, hidden: true, amount: 5 },
    ]);
    expect(JSON.stringify(result)).not.toContain('secret');
  });
});

describe('findViewerByName', () => {
  const list = [
    { username: 'LuckyFox', hideProfile: false },
    { username: 'Ghost', hideProfile: true },
  ];
  it('ищет без учёта регистра и с @', () => {
    expect(findViewerByName(list, '@luckyfox')?.username).toBe('LuckyFox');
  });
  it('скрытый и несуществующий неотличимы', () => {
    expect(findViewerByName(list, 'ghost')).toBeNull();
    expect(findViewerByName(list, 'nobody')).toBeNull();
    expect(findViewerByName(list, '  ')).toBeNull();
  });
});

describe('toPublicStream', () => {
  it('идущий эфир: только нужные поля', () => {
    expect(
      toPublicStream({ type: 'live', title: 'Играем', game_name: 'Tetris', viewer_count: 12.7, started_at: '2026-12-01T10:00:00Z', user_id: '1', thumbnail_url: 'x' }),
    ).toEqual({ live: true, title: 'Играем', game: 'Tetris', viewers: 12, startedAt: '2026-12-01T10:00:00Z' });
  });

  it('нет строки или тип не live — офлайн', () => {
    expect(toPublicStream(undefined)).toEqual(OFFLINE_STREAM);
    expect(toPublicStream(null)).toEqual(OFFLINE_STREAM);
    expect(toPublicStream({ type: '' })).toEqual(OFFLINE_STREAM);
  });

  it('кривые значения не ломают ответ и длинные тексты режутся', () => {
    const result = toPublicStream({ type: 'live', title: 'я'.repeat(300), game_name: 5, viewer_count: 'много' });
    expect(result.title).toHaveLength(140);
    expect(result.game).toBe('');
    expect(result.viewers).toBe(0);
    expect(toPublicStream({ type: 'live', viewer_count: -3 }).viewers).toBe(0);
  });
});
