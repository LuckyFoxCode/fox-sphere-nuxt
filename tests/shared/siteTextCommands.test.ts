import { describe, expect, it } from 'vitest';
import { COMMAND_CATEGORIES } from '../../shared/commands';
import { commandText } from '../../shared/siteText/commands';

describe('commandText', () => {
  it('keeps the Russian source for ru', () => {
    const ru = commandText('ru');
    expect(ru.role('viewer', 'Все зрители')).toBe('Все зрители');
    expect(ru.description('coins', true, 'Баланс монет зрителя.')).toBe('Баланс монет зрителя.');
  });

  it('translates roles, categories and descriptions for en and uk', () => {
    for (const locale of ['en', 'uk'] as const) {
      const text = commandText(locale);
      expect(text.role('broadcaster', 'x')).not.toBe('x');
      for (const category of COMMAND_CATEGORIES) {
        // Название VIP и Founder одинаково на всех языках, поэтому сверяем описание
        expect(text.category(category.id, category).description).not.toBe(category.description);
      }
      expect(text.description('coins', true, 'x')).not.toBe('x');
      expect(text.description('gh', false, 'x')).not.toBe('x');
    }
  });

  it('falls back to the source text for an unknown text command', () => {
    expect(commandText('en').description('custom', false, 'Свой текст')).toBe('Свой текст');
  });
});
