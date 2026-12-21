import { describe, expect, it } from 'vitest';
import { BOT_SCOPES, BROADCASTER_SCOPES, isSameAccount, scopesFor } from '../../shared/twitch';
import {
  DEFAULT_FOLLOW_GOAL_MODE,
  DEFAULT_HEADER_MODE,
  DEFAULT_MUSIC_MODE,
  FOLLOW_GOAL_MODES,
  HEADER_MODES,
  MUSIC_MODES,
  WIDGETS,
  WIDGET_GROUPS,
  defaultWidgets,
  isFollowGoalMode,
  isHeaderMode,
  isMusicMode,
  isWidgetId,
  parseFollowGoalModeUpdate,
  parseHeaderModeUpdate,
  parseMusicModeUpdate,
  parseWidgetUpdate,
  parseWidgetsJson,
  toFollowGoalMode,
  toHeaderMode,
  toMusicMode,
  toWidgets,
  widgetsOfGroup,
} from '../../shared/widgets';

describe('права OAuth', () => {
  it('один аккаунт: бот и стример одно лицо, если id бота пуст или равен id стримера', () => {
    expect(isSameAccount('', '123')).toBe(true);
    expect(isSameAccount('123', '123')).toBe(true);
    expect(isSameAccount('456', '123')).toBe(false);
  });

  it('без id стримера аккаунты не считаются одним', () => {
    expect(isSameAccount('', '')).toBe(false);
    expect(isSameAccount('456', '')).toBe(false);
  });

  it('разные аккаунты получают свои права, один аккаунт — все сразу', () => {
    expect(scopesFor('bot', '456', '123')).toEqual(BOT_SCOPES);
    expect(scopesFor('broadcaster', '456', '123')).toEqual(BROADCASTER_SCOPES);
    const both = scopesFor('bot', '', '123');
    expect(both).toEqual([...BOT_SCOPES, ...BROADCASTER_SCOPES]);
    expect(scopesFor('broadcaster', '123', '123')).toEqual(both);
  });

  it('права не повторяются внутри списка и между ролями', () => {
    expect(new Set(BOT_SCOPES).size).toBe(BOT_SCOPES.length);
    expect(new Set(BROADCASTER_SCOPES).size).toBe(BROADCASTER_SCOPES.length);
    const all = [...BOT_SCOPES, ...BROADCASTER_SCOPES];
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('виджеты сцены', () => {
  it('id не повторяются, у каждого есть название', () => {
    expect(new Set(WIDGETS.map((w) => w.id)).size).toBe(WIDGETS.length);
    for (const widget of WIDGETS) expect(widget.title.length, widget.id).toBeGreaterThan(0);
  });

  it('умолчания берутся из каталога: все базовые виджеты включены', () => {
    const defaults = defaultWidgets();
    expect(defaults.chat).toBe(true);
    expect(defaults.header).toBe(true);
    expect(Object.keys(defaults)).toHaveLength(WIDGETS.length);
  });

  it('isWidgetId отличает известные id', () => {
    expect(isWidgetId('tower')).toBe(true);
    expect(isWidgetId('нет')).toBe(false);
    expect(isWidgetId(5)).toBe(false);
  });

  it('toWidgets: берёт булевы значения известных id, остальное отбрасывает', () => {
    const result = toWidgets({ chat: false, header: false, нет: true, timer: 'yes' });
    expect(result.chat).toBe(false);
    expect(result.header).toBe(false);
    expect(result.timer).toBe(true);
    expect(result).not.toHaveProperty('нет');
    expect(toWidgets(null)).toEqual(defaultWidgets());
    expect(toWidgets('строка')).toEqual(defaultWidgets());
  });

  it('parseWidgetsJson: пусто и битый JSON дают умолчание', () => {
    expect(parseWidgetsJson(null)).toEqual(defaultWidgets());
    expect(parseWidgetsJson(undefined)).toEqual(defaultWidgets());
    expect(parseWidgetsJson('')).toEqual(defaultWidgets());
    expect(parseWidgetsJson('{oops')).toEqual(defaultWidgets());
    expect(parseWidgetsJson('{"chat":false}').chat).toBe(false);
  });

  it('parseWidgetUpdate: нужны известный id и булево значение', () => {
    expect(parseWidgetUpdate({ id: 'chat', enabled: false })).toEqual({ id: 'chat', enabled: false });
    expect(parseWidgetUpdate({ id: 'нет', enabled: true })).toBeNull();
    expect(parseWidgetUpdate({ id: 'chat', enabled: 'no' })).toBeNull();
    expect(parseWidgetUpdate({ id: 'chat' })).toBeNull();
    expect(parseWidgetUpdate(null)).toBeNull();
  });
});

describe('widget groups', () => {
  it('puts every widget into a known group and every group holds a widget', () => {
    const known = new Set(WIDGET_GROUPS.map((group) => group.id));
    for (const widget of WIDGETS) expect(known.has(widget.group), widget.id).toBe(true);
    for (const group of WIDGET_GROUPS) expect(widgetsOfGroup(group.id).length, group.id).toBeGreaterThan(0);
    expect(WIDGET_GROUPS.reduce((sum, group) => sum + widgetsOfGroup(group.id).length, 0)).toBe(WIDGETS.length);
  });
});

describe('режим шапки', () => {
  it('знает full и minimal, остальное приводит к умолчанию', () => {
    expect(HEADER_MODES).toEqual(['full', 'minimal']);
    expect(DEFAULT_HEADER_MODE).toBe('full');
    expect(isHeaderMode('full')).toBe(true);
    expect(isHeaderMode('minimal')).toBe(true);
    expect(isHeaderMode('compact')).toBe(false);
    expect(isHeaderMode(null)).toBe(false);
    expect(toHeaderMode('minimal')).toBe('minimal');
    expect(toHeaderMode('unknown')).toBe('full');
    expect(toHeaderMode(undefined)).toBe('full');
  });

  it('parseHeaderModeUpdate принимает только известный режим', () => {
    expect(parseHeaderModeUpdate({ mode: 'minimal' })).toBe('minimal');
    expect(parseHeaderModeUpdate({ mode: 'full' })).toBe('full');
    expect(parseHeaderModeUpdate({ mode: 'other' })).toBeNull();
    expect(parseHeaderModeUpdate({})).toBeNull();
    expect(parseHeaderModeUpdate(null)).toBeNull();
  });
});

describe('режим плеера музыки', () => {
  it('знает full и minimal, остальное приводит к умолчанию', () => {
    expect(MUSIC_MODES).toEqual(['full', 'minimal']);
    expect(DEFAULT_MUSIC_MODE).toBe('full');
    expect(isMusicMode('full')).toBe(true);
    expect(isMusicMode('minimal')).toBe(true);
    expect(isMusicMode('compact')).toBe(false);
    expect(isMusicMode(null)).toBe(false);
    expect(toMusicMode('minimal')).toBe('minimal');
    expect(toMusicMode('unknown')).toBe('full');
    expect(toMusicMode(undefined)).toBe('full');
  });

  it('parseMusicModeUpdate принимает только известный режим', () => {
    expect(parseMusicModeUpdate({ mode: 'minimal' })).toBe('minimal');
    expect(parseMusicModeUpdate({ mode: 'full' })).toBe('full');
    expect(parseMusicModeUpdate({ mode: 'other' })).toBeNull();
    expect(parseMusicModeUpdate({})).toBeNull();
    expect(parseMusicModeUpdate(null)).toBeNull();
  });
});

describe('режим виджета цели фолловеров', () => {
  it('знает full и minimal, остальное приводит к умолчанию', () => {
    expect(FOLLOW_GOAL_MODES).toEqual(['full', 'minimal']);
    expect(DEFAULT_FOLLOW_GOAL_MODE).toBe('full');
    expect(isFollowGoalMode('full')).toBe(true);
    expect(isFollowGoalMode('minimal')).toBe(true);
    expect(isFollowGoalMode('compact')).toBe(false);
    expect(isFollowGoalMode(null)).toBe(false);
    expect(toFollowGoalMode('minimal')).toBe('minimal');
    expect(toFollowGoalMode('unknown')).toBe('full');
    expect(toFollowGoalMode(undefined)).toBe('full');
    expect(defaultWidgets().followgoal).toBe(false);
  });

  it('parseFollowGoalModeUpdate принимает только известный режим', () => {
    expect(parseFollowGoalModeUpdate({ mode: 'minimal' })).toBe('minimal');
    expect(parseFollowGoalModeUpdate({ mode: 'full' })).toBe('full');
    expect(parseFollowGoalModeUpdate({ mode: 'other' })).toBeNull();
    expect(parseFollowGoalModeUpdate({})).toBeNull();
    expect(parseFollowGoalModeUpdate(null)).toBeNull();
  });
});
