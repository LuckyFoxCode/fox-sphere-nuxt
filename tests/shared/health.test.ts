import { describe, expect, it } from 'vitest';
import { summarizeHealth } from '../../shared/health';

describe('summarizeHealth', () => {
  it('всё работает', () => {
    expect(summarizeHealth(true, true)).toEqual({ status: 'ok', db: 'ok', bot: 'ok' });
  });
  it('выключенный бот не считается поломкой', () => {
    expect(summarizeHealth(true, null)).toEqual({ status: 'ok', db: 'ok', bot: 'off' });
  });
  it('упавший бот или база дают down', () => {
    expect(summarizeHealth(true, false).status).toBe('down');
    expect(summarizeHealth(false, true).status).toBe('down');
    expect(summarizeHealth(false, null).status).toBe('down');
  });
});
