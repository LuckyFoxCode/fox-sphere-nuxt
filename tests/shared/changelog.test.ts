import { describe, expect, it } from 'vitest';
import { CHANGELOG } from '../../shared/changelog';

describe('changelog', () => {
  it('has valid entries with all locales', () => {
    expect(CHANGELOG.length).toBeGreaterThan(0);
    for (const entry of CHANGELOG) {
      expect(entry.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.title.ru.trim().length).toBeGreaterThan(0);
      expect(entry.title.en.trim().length).toBeGreaterThan(0);
      expect(entry.title.uk.trim().length).toBeGreaterThan(0);
      expect(entry.items.length).toBeGreaterThan(0);
      for (const item of entry.items) {
        expect(['added', 'improved', 'fixed']).toContain(item.kind);
        expect(item.text.ru.trim().length).toBeGreaterThan(0);
        expect(item.text.en.trim().length).toBeGreaterThan(0);
        expect(item.text.uk.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
