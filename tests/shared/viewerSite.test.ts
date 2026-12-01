import { describe, expect, it } from 'vitest';
import { avatarLetter, publicTextCommands, safeAvatarUrl, siteLinkFor } from '../../shared/viewerSite';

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
