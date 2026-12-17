import { describe, expect, it } from 'vitest';
import {
  buildEntry,
  createStormDetector,
  createWriteBudget,
  describeError,
  fingerprintOf,
  isOutdatedErrorVersion,
  parseErrorLogArchiveRequest,
} from '../../shared/errorLog';

describe('describeError', () => {
  it('берёт сообщение и стек из Error', () => {
    const result = describeError(new Error('сломалось'));
    expect(result.message).toBe('сломалось');
    expect(result.stack).toContain('Error');
  });
  it('понимает строки и объекты', () => {
    expect(describeError('текст')).toEqual({ message: 'текст', stack: null });
    expect(describeError({ a: 1 }).message).toBe('{"a":1}');
  });
  it('не падает на цикличном объекте', () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(describeError(loop).message).toBe('[object Object]');
  });
});

describe('fingerprintOf / buildEntry', () => {
  it('числа в сообщении не меняют отпечаток', () => {
    expect(fingerprintOf('команда !spin', 'viewer 5 not found')).toBe(fingerprintOf('команда !spin', 'viewer 77 not found'));
  });
  it('разные места дают разные отпечатки', () => {
    expect(fingerprintOf('a', 'x')).not.toBe(fingerprintOf('b', 'x'));
  });
  it('обрезает длинные сообщения и стек', () => {
    const error = new Error('x'.repeat(2000));
    error.stack = 'y'.repeat(9000);
    const entry = buildEntry('bot', 'error', 'место', error);
    expect(entry.message.length).toBe(500);
    expect(entry.stack?.length).toBe(4000);
    expect(entry.source).toBe('bot');
    expect(entry.version).toBeNull();
  });
  it('сохраняет и нормализует версию приложения', () => {
    expect(buildEntry('web', 'error', 'GET /', 'err', ' 0.18.1 ').version).toBe('0.18.1');
    expect(buildEntry('web', 'error', 'GET /', 'err', '   ').version).toBeNull();
    expect(buildEntry('web', 'error', 'GET /', 'err', 'v'.repeat(50)).version?.length).toBe(32);
  });
});

describe('isOutdatedErrorVersion', () => {
  it('отличает прошлую версию от текущей', () => {
    expect(isOutdatedErrorVersion('0.18.0', '0.18.1')).toBe(true);
    expect(isOutdatedErrorVersion('0.18.1', '0.18.1')).toBe(false);
    expect(isOutdatedErrorVersion(null, '0.18.1')).toBe(false);
    expect(isOutdatedErrorVersion('  ', '0.18.1')).toBe(false);
    expect(isOutdatedErrorVersion('0.18.0', '')).toBe(false);
  });
});

describe('parseErrorLogArchiveRequest', () => {
  it('принимает булево поле archived и отклоняет остальное', () => {
    expect(parseErrorLogArchiveRequest({ archived: true })).toEqual({ archived: true });
    expect(parseErrorLogArchiveRequest({ archived: false })).toEqual({ archived: false });
    expect(parseErrorLogArchiveRequest({ archived: 'yes' })).toBeNull();
    expect(parseErrorLogArchiveRequest({})).toBeNull();
    expect(parseErrorLogArchiveRequest(null)).toBeNull();
  });
});

describe('createWriteBudget', () => {
  it('пускает до лимита и открывает новое окно', () => {
    const allow = createWriteBudget(2, 1000);
    expect([allow(0), allow(1), allow(2)]).toEqual([true, true, false]);
    expect(allow(1000)).toBe(true);
  });
});

describe('createStormDetector', () => {
  it('срабатывает на пороге внутри окна', () => {
    const storm = createStormDetector(3, 1000);
    expect([storm(0), storm(10), storm(20)]).toEqual([false, false, true]);
  });
  it('старые события выпадают из окна', () => {
    const storm = createStormDetector(2, 1000);
    storm(0);
    expect(storm(2000)).toBe(false);
  });
});
