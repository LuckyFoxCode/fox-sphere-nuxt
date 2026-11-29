import { describe, expect, it } from 'vitest';
import {
  CHAT_MESSAGE_LIMIT,
  CODE_COMMANDS,
  COMMAND_CATEGORIES,
  COMMAND_ROLES,
  MAX_RESPONSES,
  TEXT_COMMAND_INFO,
  cleanResponses,
  codeCommand,
  parseTextCommandUpdate,
  resolveCommandPrefix,
  responseLength,
  type CodeCommandName,
} from '../../shared/commands';

const names = Object.keys(CODE_COMMANDS) as CodeCommandName[];
const categoryIds = COMMAND_CATEGORIES.map((c) => c.id) as string[];
const all = (text: string) => ({ en: [text], uk: [text], ru: [text] });

describe('команды из кода', () => {
  it('ни имя, ни алиас не повторяются: иначе две команды дерутся за одно слово', () => {
    const words = names.flatMap((name) => [name, ...CODE_COMMANDS[name].aliases]);
    expect(new Set(words).size).toBe(words.length);
  });

  it('у каждой команды известные роль и группа, и есть описание', () => {
    for (const name of names) {
      const meta = CODE_COMMANDS[name];
      expect(Object.keys(COMMAND_ROLES), name).toContain(meta.role);
      expect(categoryIds, name).toContain(meta.category);
      expect(meta.description.length, name).toBeGreaterThan(0);
    }
  });

  it('codeCommand отдаёт копию алиасов, чтобы бот не менял каталог', () => {
    const command = codeCommand('coins');
    expect(command.name).toBe('coins');
    expect(command.aliases).toEqual([...CODE_COMMANDS.coins.aliases]);
    command.aliases.push('xxx');
    expect(CODE_COMMANDS.coins.aliases).not.toContain('xxx');
  });

  it('команды управления (vip, буст, таймер) не доступны обычным зрителям', () => {
    for (const name of ['addvip', 'removevip', 'xpboost', 'timer', 'stoptimer', 'addfounder'] as const) {
      expect(CODE_COMMANDS[name].role, name).toBe('moderator');
    }
    expect(CODE_COMMANDS.runlottery.role).toBe('broadcaster');
  });

  it('id групп не повторяются, а у текстовых команд группа известна', () => {
    expect(new Set(categoryIds).size).toBe(categoryIds.length);
    for (const [name, info] of Object.entries(TEXT_COMMAND_INFO)) {
      expect(categoryIds, name).toContain(info.category);
    }
  });
});

describe('префикс команд', () => {
  it('заданное значение главнее, без него dev даёт !t, а prod даёт !', () => {
    expect(resolveCommandPrefix('?', 'production')).toBe('?');
    expect(resolveCommandPrefix(undefined, 'production')).toBe('!');
    expect(resolveCommandPrefix('', 'development')).toBe('!t');
    expect(resolveCommandPrefix(undefined, undefined)).toBe('!t');
  });
});

describe('ответы текстовых команд', () => {
  it('responseLength считает подстановки по самым длинным значениям', () => {
    expect(responseLength('hi', '!')).toBe(2);
    expect(responseLength('{user}', '!')).toBe(25);
    expect(responseLength('{version}', '!')).toBe(12);
    expect(responseLength('{prefix}', '!t')).toBe(2);
    expect(responseLength('{prefix}{prefix}', '!tt')).toBe(6);
  });

  it('cleanResponses склеивает переносы пробелом и выбрасывает пустое', () => {
    expect(cleanResponses(['a\nb', '  c  ', '', '   ', 'd\r\n\te'])).toEqual(['a b', 'c', 'd e']);
  });
});

describe('parseTextCommandUpdate', () => {
  it('принимает переключатель отдельно', () => {
    expect(parseTextCommandUpdate({ enabled: false }, '!')).toEqual({ ok: true, update: { enabled: false } });
  });

  it('принимает ответы сразу на трёх языках и чистит их', () => {
    const result = parseTextCommandUpdate({ responses: all('  hello\nworld ') }, '!');
    expect(result).toEqual({ ok: true, update: { responses: all('hello world') } });
  });

  it('отвергает пустой запрос, не-объект и неверный переключатель', () => {
    expect(parseTextCommandUpdate(null, '!')).toMatchObject({ ok: false });
    expect(parseTextCommandUpdate({}, '!')).toMatchObject({ ok: false, error: 'Нечего сохранять.' });
    expect(parseTextCommandUpdate({ enabled: 'yes' }, '!')).toMatchObject({ ok: false });
  });

  it('отвергает ответы не на всех языках, не массивы и не строки', () => {
    expect(parseTextCommandUpdate({ responses: 5 }, '!')).toMatchObject({ ok: false });
    expect(parseTextCommandUpdate({ responses: { en: ['a'], uk: ['a'] } }, '!')).toMatchObject({ ok: false });
    expect(parseTextCommandUpdate({ responses: { en: [1], uk: ['a'], ru: ['a'] } }, '!')).toMatchObject({ ok: false });
  });

  it('отвергает язык без ответов, слишком много вариантов и слишком длинный ответ', () => {
    expect(parseTextCommandUpdate({ responses: { ...all('a'), ru: ['   '] } }, '!')).toMatchObject({
      ok: false,
      error: 'ru: нужен хотя бы один ответ.',
    });
    const many = Array.from({ length: MAX_RESPONSES + 1 }, (_, i) => `v${i}`);
    expect(parseTextCommandUpdate({ responses: { ...all('a'), en: many } }, '!')).toMatchObject({ ok: false });
    const long = 'x'.repeat(CHAT_MESSAGE_LIMIT + 1);
    expect(parseTextCommandUpdate({ responses: all(long) }, '!')).toMatchObject({ ok: false });
    expect(parseTextCommandUpdate({ responses: all('x'.repeat(CHAT_MESSAGE_LIMIT)) }, '!')).toMatchObject({ ok: true });
  });

  it('длину считает с подстановками: короткий шаблон с {user} может не влезть', () => {
    const template = '{user}'.repeat(21);
    expect(responseLength(template, '!')).toBeGreaterThan(CHAT_MESSAGE_LIMIT);
    expect(parseTextCommandUpdate({ responses: all(template) }, '!')).toMatchObject({ ok: false });
  });
});
