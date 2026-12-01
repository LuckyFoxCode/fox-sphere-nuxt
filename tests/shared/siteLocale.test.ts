import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, fill, isSiteLocale, pickLocale, plural } from '../../shared/siteLocale';
import { en } from '../../shared/siteText/en';
import { ru } from '../../shared/siteText/ru';
import { uk } from '../../shared/siteText/uk';

const keys = (value: unknown, prefix = ''): string[] =>
  Array.isArray(value)
    ? [`${prefix}[]`]
    : value && typeof value === 'object'
      ? Object.entries(value).flatMap(([key, inner]) => keys(inner, `${prefix}.${key}`))
      : [prefix];

describe('siteLocale', () => {
  it('validates locales', () => {
    expect(isSiteLocale('uk')).toBe(true);
    expect(isSiteLocale('de')).toBe(false);
    expect(isSiteLocale(null)).toBe(false);
  });

  it('prefers the saved locale, then the browser, then the default', () => {
    expect(pickLocale('ru', ['en-US'])).toBe('ru');
    expect(pickLocale(null, ['de-DE', 'uk-UA'])).toBe('uk');
    expect(pickLocale('xx', ['fr'])).toBe(DEFAULT_LOCALE);
  });

  it('picks plural forms', () => {
    const forms = ['день', 'дні', 'днів'];
    expect(plural('ru', 1, forms)).toBe('день');
    expect(plural('ru', 3, forms)).toBe('дні');
    expect(plural('uk', 11, forms)).toBe('днів');
    expect(plural('uk', 21, forms)).toBe('день');
    expect(plural('en', 1, ['day', 'days'])).toBe('day');
    expect(plural('en', 2, ['day', 'days'])).toBe('days');
  });

  it('fills placeholders', () => {
    expect(fill('Hi {name} {name} {x}', { name: 'Fox' })).toBe('Hi Fox Fox {x}');
  });

  it('keeps the same keys in every language', () => {
    expect(keys(en)).toEqual(keys(ru));
    expect(keys(uk)).toEqual(keys(ru));
  });
});
