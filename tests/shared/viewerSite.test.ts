import { describe, expect, it } from 'vitest';
import { avatarLetter, safeAvatarUrl } from '../../shared/viewerSite';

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
