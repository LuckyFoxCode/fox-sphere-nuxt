import { describe, expect, it } from 'vitest';
import { formatDateIn, formatShortDateIn } from '~/utils/siteFormat';

const words = { today: 'today', yesterday: 'yesterday' };
const now = new Date(2026, 11, 10, 20, 0);

describe('siteFormat', () => {
  it('writes today and yesterday with the given words', () => {
    expect(formatShortDateIn('en', new Date(2026, 11, 10, 9, 5).toISOString(), words, now)).toMatch(/^today /);
    expect(formatShortDateIn('en', new Date(2026, 11, 9, 9, 5).toISOString(), words, now)).toMatch(/^yesterday /);
  });

  it('shows the year only for another year', () => {
    const sameYear = formatShortDateIn('en', new Date(2026, 5, 1, 9, 5).toISOString(), words, now);
    const otherYear = formatShortDateIn('en', new Date(2025, 5, 1, 9, 5).toISOString(), words, now);
    expect(sameYear).not.toContain('2026');
    expect(otherYear).toContain('2025');
  });

  it('formats a full date and a missing one', () => {
    expect(formatDateIn('uk', new Date(2026, 5, 1, 9, 5).toISOString())).toContain('2026');
    expect(formatDateIn('ru', null)).toBe('—');
  });
});
