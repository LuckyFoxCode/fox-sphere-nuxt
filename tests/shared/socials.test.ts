import { describe, expect, it } from 'vitest';
import { checkSocials, DEFAULT_SOCIALS, isSocialKind, MAX_SOCIALS, parseSocials } from '../../shared/socials';

describe('checkSocials', () => {
  it('принимает https-ссылку и подставляет имя сети, если подпись пустая', () => {
    expect(checkSocials([{ kind: 'telegram', url: ' https://t.me/fox ', label: '  ' }])).toEqual({
      ok: true,
      links: [{ kind: 'telegram', url: 'https://t.me/fox', label: 'Telegram' }],
    });
  });

  it('режет подпись до 40 знаков', () => {
    const result = checkSocials([{ kind: 'site', url: 'https://blog.example.com', label: 'я'.repeat(60) }]);
    expect(result.ok && result.links[0]?.label).toHaveLength(40);
  });

  it.each([
    ['http', 'http://t.me/fox'],
    ['javascript', 'javascript:alert(1)'],
    ['с логином', 'https://user:pass@t.me/fox'],
    ['без домена', 'https://localhost'],
    ['не адрес', 'просто текст'],
    ['слишком длинный', `https://example.com/${'a'.repeat(250)}`],
  ])('отклоняет адрес: %s', (_name, url) => {
    expect(checkSocials([{ kind: 'site', url, label: '' }]).ok).toBe(false);
  });

  it('отклоняет чужую сеть, не список и слишком длинный список', () => {
    expect(checkSocials([{ kind: 'myspace', url: 'https://example.com' }]).ok).toBe(false);
    expect(checkSocials([null]).ok).toBe(false);
    expect(checkSocials('x').ok).toBe(false);
    const many = Array.from({ length: MAX_SOCIALS + 1 }, () => ({ kind: 'site', url: 'https://example.com' }));
    expect(checkSocials(many).ok).toBe(false);
  });

  it('пустой список допустим', () => {
    expect(checkSocials([])).toEqual({ ok: true, links: [] });
  });
});

describe('parseSocials', () => {
  it('не задано или битое — null (будут значения по умолчанию)', () => {
    expect(parseSocials(null)).toBeNull();
    expect(parseSocials('')).toBeNull();
    expect(parseSocials('{')).toBeNull();
    expect(parseSocials('[{"kind":"x","url":"http://bad"}]')).toBeNull();
  });

  it('пустой список сохраняется пустым', () => {
    expect(parseSocials('[]')).toEqual([]);
  });

  it('читает сохранённое', () => {
    expect(parseSocials(JSON.stringify(DEFAULT_SOCIALS))).toEqual(DEFAULT_SOCIALS);
  });
});

describe('isSocialKind', () => {
  it('знает только свои сети', () => {
    expect(isSocialKind('twitch')).toBe(true);
    expect(isSocialKind('toString')).toBe(false);
    expect(isSocialKind(1)).toBe(false);
  });
});
